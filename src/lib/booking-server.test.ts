import { describe, expect, it, vi } from "vitest";
import { BOOKING_TERMS_VERSION, windowStart } from "@/lib/booking";
import { handleBooking, MAX_BODY_BYTES } from "@/lib/booking-server";
import { CONSENT_VERSION } from "@/lib/intake";
import type { IntakeDeps } from "@/lib/intake-server";

const SALT = "test-salt-0123456789";
const pricing = {
  version: 3, confirmed: true,
  baseCents: 6000, perBedroomCents: 2500, perBathroomCents: 2000, per100SqftCents: 500, minimumVisitCents: 9000,
  standardBps: 10000, deepBps: 15000, moveOutBps: 17500, postRenovationBps: 20000,
  discountWeeklyBps: 1500, discountBiweeklyBps: 1000, discountMonthlyBps: 500,
  baseMinutes: 60, perBedroomMinutes: 20, perBathroomMinutes: 20, per100SqftMinutes: 6, lateCancelFeeCents: 4000, lateCancelHours: 24,
  addons: [{ key: "inside_oven", label: "Inside the oven", priceCents: 3500, minutes: 30, active: true, sortOrder: 1 }],
};
const noon = () => new Date("2026-12-20T17:00:00Z");
const start = windowStart("2026-12-22", 9).toISOString();
const good = {
  name: "Bea Booker", phone: "(332) 555-0141", email: "bea@example.com", addressLine1: "1 Test Way", zip: "12345",
  beds: 2, bathsHalves: 2, sqft: 900, cleanType: "standard", frequency: "weekly", addonKeys: ["inside_oven"], startAt: start,
  pricingVersion: 3, acceptTerms: true, termsVersion: BOOKING_TERMS_VERSION, consent: true, consentVersion: CONSENT_VERSION, elapsedMs: 9000, turnstileToken: "t",
};
const headers = (extra: Record<string, string> = {}) => new Headers({ "content-type": "application/json", "x-real-ip": "203.0.113.9", ...extra });

type Call = { fn: string; args: Record<string, unknown> };
function setup(over: { context?: Partial<{ zips: string[]; cities: string[]; confirmed: boolean; version: number }>; turnstile?: "pass" | "fail"; bookingError?: { code: string; message: string }; contextError?: boolean } = {}) {
  const calls: Call[] = [];
  const hits = new Map<string, number>();
  const db = {
    rpc: vi.fn(async (fn: string, args: Record<string, unknown>) => {
      calls.push({ fn, args });
      if (fn === "public_booking_context") {
        if (over.contextError) return { data: null, error: { code: "XX000", message: "boom" } };
        return { data: { pricing: { ...pricing, confirmed: over.context?.confirmed ?? true, version: over.context?.version ?? 3 }, zips: over.context?.zips ?? [], cities: over.context?.cities ?? [], taxOn: false }, error: null };
      }
      if (fn === "intake_rate_hit") {
        const key = String(args.p_key);
        const n = (hits.get(key) ?? 0) + 1;
        if (n > Number(args.p_limit)) return { data: false, error: null };
        hits.set(key, n);
        return { data: true, error: null };
      }
      if (over.bookingError) return { data: null, error: over.bookingError };
      return { data: { booking_id: "b1", booking_number: 41, status: "awaiting_card", card_token: "tok123" }, error: null };
    }),
  };
  const fetchMock = vi.fn(async () => Response.json({ success: over.turnstile !== "fail" }));
  const deps = { db, env: { INTAKE_IP_SALT: SALT, TURNSTILE_SECRET_KEY: "secret", NODE_ENV: "production" }, fetch: fetchMock, now: noon } as unknown as IntakeDeps;
  return { deps, calls, bookingCalls: () => calls.filter((c) => c.fn === "create_booking") };
}
const send = (deps: IntakeDeps, body: unknown, h = headers()) => handleBooking(deps, typeof body === "string" ? body : JSON.stringify(body), h);

describe("a good booking", () => {
  it("recomputes the quote from the saved prices and sends the card link", async () => {
    const s = setup();
    const r = await send(s.deps, good);
    expect(r.status).toBe(200);
    expect(r.body).toEqual({ ok: true, bookingNumber: 41, status: "awaiting_card", cardUrl: "/card/tok123" });
    const a = s.bookingCalls()[0]?.args;
    // 17,500 less 15% = 14,875 a visit; the oven is on the first visit only
    expect(a).toMatchObject({ p_cleaning_cents: 14875, p_addons_cents: 3500, p_first_visit_cents: 18375, p_recurring_cents: 14875, p_minutes: 210, p_pricing_version: 3, p_terms_version: BOOKING_TERMS_VERSION, p_phone: "+13325550141", p_zip: "12345", p_first_name: "Bea", p_last_name: "Booker" });
    expect(String(a?.p_terms_wording)).toContain("$40");
    expect(String(a?.p_terms_wording)).toContain("24 hours");
  });
  it("takes no price from the browser", async () => {
    expect((await send(setup().deps, { ...good, firstVisitCents: 1 })).status).toBe(400);
    expect((await send(setup().deps, { ...good, quote: { total: 1 } })).status).toBe(400);
  });
  it("a returning customer with a card is confirmed with no link", async () => {
    const s = setup();
    s.deps.db.rpc = vi.fn(async (fn: string) => (fn === "create_booking" ? { data: { booking_number: 7, status: "confirmed", card_token: null }, error: null } : fn === "public_booking_context" ? { data: { pricing, zips: [], cities: [], taxOn: false }, error: null } : { data: true, error: null })) as never;
    const r = await send(s.deps, good);
    expect(r.body).toMatchObject({ ok: true, status: "confirmed", cardUrl: null });
  });
});

describe("what the owner controls", () => {
  it("stays closed until the prices are confirmed", async () => {
    const s = setup({ context: { confirmed: false } });
    const r = await send(s.deps, good);
    expect(r.status).toBe(503);
    expect(s.bookingCalls()).toHaveLength(0);
  });
  it("takes any zip until an area is set, then refuses zips outside it", async () => {
    expect((await send(setup().deps, { ...good, zip: "99999" })).status).toBe(200);
    const area = { zips: ["12345"] };
    const outside = await send(setup({ context: area }).deps, { ...good, zip: "99999" });
    expect(outside.status).toBe(400);
    expect(outside.body).toMatchObject({ ok: false, fields: { zip: ["We don't clean in that zip code yet."] } });
    expect((await send(setup({ context: area }).deps, good)).status).toBe(200);
  });
  it("refuses a booking made against old prices", async () => {
    const r = await send(setup({ context: { version: 4 } }).deps, good);
    expect(r.status).toBe(409);
    expect(r.body).toMatchObject({ ok: false, error: "stale_prices" });
  });
  it("refuses an add-on that isn't offered", async () => {
    expect((await send(setup().deps, { ...good, addonKeys: ["nope"] })).status).toBe(400);
  });
  it("refuses a time that isn't an arrival window", async () => {
    expect((await send(setup().deps, { ...good, startAt: "2026-12-22T14:30:00.000Z" })).status).toBe(400);
  });
});

describe("agreeing and abuse", () => {
  it("needs the cancellation policy accepted, and the current wording", async () => {
    expect((await send(setup().deps, { ...good, acceptTerms: false })).status).toBe(400);
    expect((await send(setup().deps, { ...good, termsVersion: "old" })).status).toBe(409);
  });
  it("answers a bot like a success and stores nothing", async () => {
    const s = setup();
    const r = await send(s.deps, { ...good, website: "http://spam.example" });
    expect(r.status).toBe(200);
    expect(s.bookingCalls()).toHaveLength(0);
    const fast = await send(setup().deps, { ...good, elapsedMs: 100 });
    expect(fast.status).toBe(200);
  });
  it("needs Turnstile in production", async () => {
    expect((await send(setup({ turnstile: "fail" }).deps, good)).status).toBe(403);
  });
  it("limits one address, then one person", async () => {
    const s = setup();
    for (let i = 0; i < 5; i++) await send(s.deps, { ...good, phone: `(332) 555-01${50 + i}` });
    const r = await send(s.deps, { ...good, phone: "(332) 555-0199" });
    expect(r.status).toBe(429);
    const p = setup();
    const codes: number[] = [];
    for (let i = 0; i < 5; i++) codes.push((await send(p.deps, good, headers({ "x-real-ip": `203.0.113.${20 + i}` }))).status);
    expect(codes).toEqual([200, 200, 200, 200, 429]);
  });
  it("refuses an oversized or non-JSON request", async () => {
    expect((await send(setup().deps, { ...good, accessNotes: "x".repeat(MAX_BODY_BYTES) })).status).toBe(400);
    expect((await send(setup().deps, good, new Headers({ "content-type": "text/plain" }))).status).toBe(400);
  });
  it("needs a salt", async () => {
    const s = setup();
    (s.deps.env as Record<string, string | undefined>).INTAKE_IP_SALT = undefined;
    expect((await send(s.deps, good)).status).toBe(503);
  });
});

describe("database answers", () => {
  it("maps stale prices and a double booking, and never leaks anything else", async () => {
    expect((await send(setup({ bookingError: { code: "KC001", message: "prices changed" } }).deps, good)).status).toBe(409);
    expect((await send(setup({ bookingError: { code: "23505", message: "duplicate key value" } }).deps, good)).body).toMatchObject({ error: "taken" });
    const leak = await send(setup({ bookingError: { code: "XX000", message: "relation contacts boom +13325550141" } }).deps, good);
    expect(leak.status).toBe(500);
    expect(JSON.stringify(leak.body)).not.toContain("+1332");
    expect(JSON.stringify(leak.body)).not.toContain("contacts");
  });
  it("passes a readable refusal through", async () => {
    const r = await send(setup({ bookingError: { code: "KC005", message: "choose an arrival window from the list" } }).deps, good);
    expect(r.status).toBe(400);
  });
  it("fails closed when the prices can't be read", async () => {
    expect((await send(setup({ contextError: true }).deps, good)).status).toBe(500);
  });
});
