import { z } from "zod";

// Home cleaning prices (the instant quote). Money is integer cents, shares are basis points; the database
// checks the same ranges again (residential_pricing, save_home_pricing).

export const CLEAN_TYPES = ["standard", "deep", "move_out", "post_renovation"] as const;
export type CleanType = (typeof CLEAN_TYPES)[number];
export const cleanTypeLabel: Record<CleanType, string> = { standard: "Standard clean", deep: "Deep clean", move_out: "Move-in or move-out clean", post_renovation: "Post-renovation clean" };

export const FREQUENCIES = ["one_time", "weekly", "biweekly", "monthly"] as const;
export type Frequency = (typeof FREQUENCIES)[number];
export const frequencyLabel: Record<Frequency, string> = { one_time: "One time", weekly: "Every week", biweekly: "Every 2 weeks", monthly: "Every 4 weeks" };

const int = (min: number, max: number, msg: string) => z.number({ message: msg }).int(msg).min(min, msg).max(max, msg);

export const addonSchema = z.object({
  key: z.string().regex(/^[a-z][a-z0-9_]{1,40}$/, "Use lowercase letters, numbers and underscores"),
  label: z.string().trim().min(1, "Name the add-on").max(80),
  priceCents: int(0, 1_000_000, "Enter dollars, like 35"),
  minutes: int(0, 600, "Between 0 and 600 minutes"),
  active: z.boolean(),
  sortOrder: int(0, 10_000, "A whole number"),
});
export type Addon = z.infer<typeof addonSchema>;

export const homePricingRulesSchema = z
  .object({
    baseCents: int(0, 10_000_000, "Enter dollars, like 60"),
    perBedroomCents: int(0, 1_000_000, "Enter dollars, like 25"),
    perBathroomCents: int(0, 1_000_000, "Enter dollars, like 20"),
    per100SqftCents: int(0, 100_000, "Enter dollars, like 5"),
    minimumVisitCents: int(0, 10_000_000, "Enter dollars, like 90"),
    standardBps: int(5_000, 50_000, "Between 50% and 500% of a standard clean"),
    deepBps: int(5_000, 50_000, "Between 50% and 500% of a standard clean"),
    moveOutBps: int(5_000, 50_000, "Between 50% and 500% of a standard clean"),
    postRenovationBps: int(5_000, 50_000, "Between 50% and 500% of a standard clean"),
    discountWeeklyBps: int(0, 5_000, "Between 0% and 50%"),
    discountBiweeklyBps: int(0, 5_000, "Between 0% and 50%"),
    discountMonthlyBps: int(0, 5_000, "Between 0% and 50%"),
    baseMinutes: int(0, 1_440, "Between 0 and 1,440 minutes"),
    perBedroomMinutes: int(0, 600, "Between 0 and 600 minutes"),
    perBathroomMinutes: int(0, 600, "Between 0 and 600 minutes"),
    per100SqftMinutes: int(0, 100, "Between 0 and 100 minutes"),
    lateCancelFeeCents: int(0, 1_000_000, "Enter dollars, like 40"),
    lateCancelHours: int(0, 168, "Between 0 and 168 hours"),
    addons: z.array(addonSchema).max(30, "Up to 30 add-ons"),
  })
  .strict()
  .refine((r) => new Set(r.addons.map((a) => a.key)).size === r.addons.length, { path: ["addons"], message: "Each add-on needs its own key" });
export type HomePricingRules = z.infer<typeof homePricingRulesSchema>;

export const saveHomePricingSchema = z.object({ expectedVersion: z.number().int().min(1), rules: homePricingRulesSchema });

/** What home_pricing_snapshot() returns: the prices plus the version and whether the owner has confirmed them. */
export const homePricingSnapshotSchema = z.object({ version: z.number().int().min(1), confirmed: z.boolean() }).and(homePricingRulesSchema);
export type HomePricingSnapshot = z.infer<typeof homePricingSnapshotSchema>;

/** What a customer chooses on the booking page. Baths are counted in halves (3 = one and a half) so everything stays an integer. */
export const homeQuoteInputSchema = z.object({
  beds: int(0, 12, "Between 0 and 12 bedrooms"),
  bathsHalves: int(1, 20, "Between 1 and 10 bathrooms"),
  sqft: int(200, 20_000, "Between 200 and 20,000 sq ft"),
  cleanType: z.enum(CLEAN_TYPES),
  frequency: z.enum(FREQUENCIES),
  addonKeys: z.array(z.string().regex(/^[a-z][a-z0-9_]{1,40}$/)).max(10).default([]),
});
export type HomeQuoteInput = z.infer<typeof homeQuoteInputSchema>;
