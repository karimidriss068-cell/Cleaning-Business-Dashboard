import { z } from "zod";
import { normalizeEmail, normalizeUsPhone } from "@/lib/leads";
import { CLEAN_TYPES, FREQUENCIES, homePricingSnapshotSchema } from "@/lib/schemas/home-pricing";

const utmSchema = z.record(z.string().max(40), z.string().max(200)).default({});

/** What the public booking page sends. Strict: an unknown field is refused. The price is never taken from the browser. */
export const bookingRequestSchema = z
  .object({
    name: z.string().trim().min(1, "Please tell us your name").max(120).refine((v) => !/https?:|www\./i.test(v), "Please enter your name, not a link"),
    phone: z.string().trim().max(30).refine((v) => normalizeUsPhone(v) !== null, "That isn't a valid US phone number"),
    email: z.string().trim().max(254).refine((v) => z.string().email().safeParse(normalizeEmail(v)).success, "That email address isn't valid").optional(),
    addressLine1: z.string().trim().min(3, "Enter your street address").max(160),
    addressLine2: z.string().trim().max(80).optional(),
    zip: z.string().trim().regex(/^\d{5}$/, "Enter your 5-digit zip code"),
    beds: z.number().int().min(0, "Between 0 and 12 bedrooms").max(12, "Between 0 and 12 bedrooms"),
    bathsHalves: z.number().int().min(1, "Between 1 and 10 bathrooms").max(20, "Between 1 and 10 bathrooms"),
    sqft: z.number().int().min(200, "Between 200 and 20,000 sq ft").max(20_000, "Between 200 and 20,000 sq ft"),
    cleanType: z.enum(CLEAN_TYPES, { message: "Choose a clean type" }),
    frequency: z.enum(FREQUENCIES, { message: "Choose how often" }),
    addonKeys: z.array(z.string().regex(/^[a-z][a-z0-9_]{1,40}$/)).max(10).default([]),
    /** The start of the arrival window, as an ISO time. The server checks it is one of the offered windows. */
    startAt: z.string().datetime({ message: "Choose a day and an arrival window" }),
    accessNotes: z.string().trim().max(500, "Keep access notes under 500 characters").optional(),
    /** The price version the customer was shown; a booking against changed prices is refused so nobody pays a price they didn't see. */
    pricingVersion: z.number().int().min(1),
    acceptTerms: z.literal(true, { message: "Please agree to the cancellation policy to book" }),
    termsVersion: z.string().max(40),
    consent: z.boolean(),
    consentVersion: z.string().max(40).optional(),
    page: z.string().max(300).regex(/^https?:\/\//i, "Page must be a web address").optional(),
    utm: utmSchema,
    website: z.string().max(200).optional(),
    elapsedMs: z.number().int().min(0).max(86_400_000).optional(),
    turnstileToken: z.string().max(2048).optional(),
  })
  .strict();
export type BookingRequest = z.infer<typeof bookingRequestSchema>;

/** What public_booking_context() tells the server. */
export const bookingContextSchema = z.object({
  pricing: homePricingSnapshotSchema,
  zips: z.array(z.string()),
  cities: z.array(z.string()),
  taxOn: z.boolean(),
});
export type BookingContext = z.infer<typeof bookingContextSchema>;

export type BookingResponse =
  | { ok: true; bookingNumber: number; status: "awaiting_card" | "confirmed"; cardUrl: string | null }
  | { ok: false; error: "invalid" | "captcha" | "rate_limited" | "unavailable" | "server" | "stale_prices" | "taken"; message: string; fields?: Record<string, string[] | undefined> };
