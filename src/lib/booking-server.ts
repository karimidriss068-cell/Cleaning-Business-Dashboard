import "server-only";
import { z } from "zod";
import { cancellationWording, BOOKING_TERMS_VERSION, isWindowStart } from "@/lib/booking";
import { quoteHomeClean, QuoteError } from "@/lib/home-quote";
import { CONSENT_VERSION, CONSENT_WORDING, MIN_FILL_MS } from "@/lib/intake";
import { clientIp, hashKey, limited, unavailable, verifyTurnstile, withinLimit, MAX_BODY_BYTES, type IntakeDeps } from "@/lib/intake-server";
import { normalizeEmail, normalizeUsPhone } from "@/lib/leads";
import { areaStatus } from "@/lib/service-area";
import { bookingContextSchema, bookingRequestSchema, type BookingResponse } from "@/lib/schemas/booking";
import { splitName } from "@/lib/intake";

// The server half of the public booking page, in the order that keeps the expensive and the revealing steps
// last: size and shape, per-address limit, bot traps, Turnstile, then the owner's prices and service area, the
// quote recomputed from the saved prices (the browser's numbers are never trusted), the per-person limit, and
// the database. Nothing here tells a visitor whether a phone or email is already on file.

export { MAX_BODY_BYTES };
const IP_LIMIT = { limit: 5, windowSeconds: 600 };
const PERSON_LIMIT = { limit: 4, windowSeconds: 3600 };
const GLOBAL_LIMIT = { limit: 200, windowSeconds: 3600 };

export type BookingResult = { status: number; body: BookingResponse; headers?: Record<string, string> };
const fail = (status: number, error: Extract<BookingResponse, { ok: false }>["error"], message: string, fields?: Record<string, string[]>): BookingResult => ({ status, body: { ok: false, error, message, fields } });
const serverError = fail(500, "server", "Something went wrong. Please try again.");

/** Reads the owner's prices and service area (service role). Null when it can't be read or isn't valid. */
async function loadContext(db: IntakeDeps["db"]) {
  const { data, error } = await db.rpc("public_booking_context");
  const parsed = error ? null : bookingContextSchema.safeParse(data);
  return parsed?.success ? parsed.data : null;
}
export { loadContext as loadBookingContext };

export async function handleBooking(deps: IntakeDeps, rawBody: string, headers: Pick<Headers, "get">): Promise<BookingResult> {
  const salt = deps.env.INTAKE_IP_SALT;
  if (!salt || salt.length < 16) return { ...unavailable, body: { ok: false, error: "unavailable", message: "Booking is unavailable right now. Please call us." } };

  if (!(headers.get("content-type") ?? "").toLowerCase().includes("application/json") || Buffer.byteLength(rawBody) > MAX_BODY_BYTES) {
    return fail(400, "invalid", "Something was wrong with that request.");
  }
  let json: unknown;
  try {
    json = JSON.parse(rawBody);
  } catch {
    return fail(400, "invalid", "Something was wrong with that request.");
  }
  const parsed = bookingRequestSchema.safeParse(json);
  if (!parsed.success) {
    const flat = z.flattenError(parsed.error);
    return fail(400, "invalid", parsed.error.issues[0]?.message ?? "Please check the form.", flat.fieldErrors as Record<string, string[]>);
  }
  const v = parsed.data;
  const ip = clientIp(headers);
  const ipHash = hashKey(salt, `ip:${ip}`);

  const ipOk = await withinLimit(deps, `bk-ip:${ipHash}`, IP_LIMIT);
  if (ipOk === "error") return serverError;
  if (!ipOk) return limited(IP_LIMIT.windowSeconds) as BookingResult;

  // A filled hidden field or an instant submit is a bot: answer like a success so it learns nothing.
  if ((v.website ?? "") !== "" || (v.elapsedMs !== undefined && v.elapsedMs < MIN_FILL_MS)) return { status: 200, body: { ok: true, bookingNumber: 0, status: "awaiting_card", cardUrl: null } };

  const human = await verifyTurnstile(deps, v.turnstileToken, ip);
  if (human === "unavailable") return { ...unavailable, body: { ok: false, error: "unavailable", message: "Booking is unavailable right now. Please call us." } };
  if (human === "failed") return fail(403, "captcha", "We couldn't confirm you're not a robot. Please try again.");

  // The owner's prices and area. Booking stays closed until the prices have been confirmed once.
  const context = await loadContext(deps.db);
  if (!context) return serverError;
  if (!context.pricing.confirmed) return fail(503, "unavailable", "Online booking isn't open yet. Please call us and we'll book you in.");
  if (areaStatus({ zips: context.zips, cities: context.cities }, { zip: v.zip }) === "outside") {
    return fail(400, "invalid", "We don't clean in that zip code yet.", { zip: ["We don't clean in that zip code yet."] });
  }
  if (v.termsVersion !== BOOKING_TERMS_VERSION) return fail(409, "stale_prices", "This page is out of date. Please reload it and try again.");
  if (v.pricingVersion !== context.pricing.version) return fail(409, "stale_prices", "Our prices were just updated. Please reload the page to see the new price.");
  const startAt = new Date(v.startAt);
  if (!isWindowStart(startAt)) return fail(400, "invalid", "Choose an arrival window from the list.", { startAt: ["Choose an arrival window from the list."] });
  if (v.consent && v.consentVersion !== CONSENT_VERSION) return fail(400, "invalid", "This page is out of date. Please reload it and try again.");

  let quote;
  try {
    quote = quoteHomeClean({ beds: v.beds, bathsHalves: v.bathsHalves, sqft: v.sqft, cleanType: v.cleanType, frequency: v.frequency, addonKeys: v.addonKeys }, context.pricing);
  } catch (e) {
    if (e instanceof QuoteError) return fail(400, "invalid", e.message);
    throw e;
  }

  const phone = normalizeUsPhone(v.phone);
  const email = v.email ? normalizeEmail(v.email) : null;
  const person = await withinLimit(deps, `bk-p:${hashKey(salt, `person:${phone ?? email}`)}`, PERSON_LIMIT);
  if (person === "error") return serverError;
  if (!person) return limited(PERSON_LIMIT.windowSeconds) as BookingResult;
  const all = await withinLimit(deps, "bk-global", GLOBAL_LIMIT);
  if (all === "error") return serverError;
  if (!all) return { ...unavailable, body: { ok: false, error: "unavailable", message: "Booking is unavailable right now. Please call us." } };

  const { first, last } = splitName(v.name);
  const { data, error } = await deps.db.rpc("create_booking", {
    p_first_name: first,
    p_last_name: last as string,
    p_phone: phone as string,
    p_email: email as string,
    p_address_line1: v.addressLine1,
    p_zip: v.zip,
    p_beds: v.beds,
    p_baths_halves: v.bathsHalves,
    p_sqft: v.sqft,
    p_clean_type: v.cleanType,
    p_frequency: v.frequency,
    p_addon_keys: v.addonKeys,
    p_quote_lines: quote.lines,
    p_cleaning_cents: quote.cleaningCents,
    p_addons_cents: quote.addonsCents,
    p_first_visit_cents: quote.firstVisitCents,
    p_recurring_cents: quote.recurringVisitCents as number,
    p_minutes: quote.minutes,
    p_pricing_version: context.pricing.version,
    p_start_at: startAt.toISOString(),
    p_terms_version: BOOKING_TERMS_VERSION,
    p_terms_wording: cancellationWording(context.pricing.lateCancelFeeCents, context.pricing.lateCancelHours),
    p_address_line2: v.addressLine2 as string,
    p_access_notes: v.accessNotes as string,
    p_consent: v.consent,
    p_consent_wording: v.consent ? CONSENT_WORDING : (null as unknown as string),
    p_consent_version: v.consent ? CONSENT_VERSION : (null as unknown as string),
    p_utm: v.utm,
    p_page: v.page as string,
    p_ip_hash: ipHash,
  });
  if (error) {
    if (error.code === "KC001") return fail(409, "stale_prices", "Our prices were just updated. Please reload the page to see the new price.");
    if (error.code === "23505") return fail(409, "taken", "You already have a booking at that time.");
    if (error.code === "KC005") return fail(400, "invalid", error.message);
    console.error("create_booking failed", error.code ?? "unknown"); // the code only: no names, phones or addresses in logs
    return serverError;
  }
  const out = z.object({ booking_number: z.number(), status: z.enum(["awaiting_card", "confirmed"]), card_token: z.string().nullable() }).safeParse(data);
  if (!out.success) return serverError;
  return { status: 200, body: { ok: true, bookingNumber: out.data.booking_number, status: out.data.status, cardUrl: out.data.card_token ? `/card/${out.data.card_token}` : null } };
}
