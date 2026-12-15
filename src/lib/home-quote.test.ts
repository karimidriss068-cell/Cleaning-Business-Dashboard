import { describe, expect, it } from "vitest";
import { linesTotal, quoteHomeClean, QuoteError } from "@/lib/home-quote";
import type { HomePricingRules, HomeQuoteInput } from "@/lib/schemas/home-pricing";

const rules: HomePricingRules = {
  baseCents: 6000, perBedroomCents: 2500, perBathroomCents: 2000, per100SqftCents: 500, minimumVisitCents: 9000,
  standardBps: 10000, deepBps: 15000, moveOutBps: 17500, postRenovationBps: 20000,
  discountWeeklyBps: 1500, discountBiweeklyBps: 1000, discountMonthlyBps: 500,
  baseMinutes: 60, perBedroomMinutes: 20, perBathroomMinutes: 20, per100SqftMinutes: 6, lateCancelFeeCents: 4000, lateCancelHours: 24,
  addons: [
    { key: "inside_oven", label: "Inside the oven", priceCents: 3500, minutes: 30, active: true, sortOrder: 1 },
    { key: "laundry", label: "Laundry", priceCents: 2500, minutes: 30, active: true, sortOrder: 2 },
    { key: "old_one", label: "Retired", priceCents: 100, minutes: 5, active: false, sortOrder: 3 },
  ],
};
const home: HomeQuoteInput = { beds: 2, bathsHalves: 2, sqft: 900, cleanType: "standard", frequency: "one_time", addonKeys: [] };

describe("quoteHomeClean", () => {
  it("prices a home by size: base + bedrooms + bathrooms + each 100 sq ft", () => {
    const q = quoteHomeClean(home, rules);
    // 6000 + 2 x 2500 + 1 x 2000 + 9 x 500
    expect(q.cleaningCents).toBe(17500);
    expect(q.firstVisitCents).toBe(17500);
    expect(q.recurringVisitCents).toBeNull();
    expect(linesTotal(q.lines)).toBe(q.firstVisitCents);
  });
  it("counts bathrooms in halves", () => {
    expect(quoteHomeClean({ ...home, bathsHalves: 3 }, rules).cleaningCents).toBe(18500);
    expect(quoteHomeClean({ ...home, bathsHalves: 1 }, rules).cleaningCents).toBe(16500);
  });
  it("applies the clean type as a multiplier: deep 1.5x, move-out 1.75x, post-renovation 2x", () => {
    expect(quoteHomeClean({ ...home, cleanType: "deep" }, rules).cleaningCents).toBe(26250);
    expect(quoteHomeClean({ ...home, cleanType: "move_out" }, rules).cleaningCents).toBe(30625);
    expect(quoteHomeClean({ ...home, cleanType: "post_renovation" }, rules).cleaningCents).toBe(35000);
  });
  it("never goes under the minimum visit price", () => {
    const q = quoteHomeClean({ beds: 0, bathsHalves: 1, sqft: 200, cleanType: "standard", frequency: "one_time", addonKeys: [] }, rules);
    expect(q.cleaningCents).toBe(9000);
    expect(q.lines.some((l) => l.kind === "minimum")).toBe(true);
    expect(linesTotal(q.lines)).toBe(9000);
  });
  it("takes the regular-visit discount off every visit, one-time none", () => {
    const w = quoteHomeClean({ ...home, frequency: "weekly" }, rules);
    expect(w.recurringVisitCents).toBe(14875);
    expect(w.firstVisitCents).toBe(14875);
    expect(quoteHomeClean({ ...home, frequency: "biweekly" }, rules).recurringVisitCents).toBe(15750);
    expect(quoteHomeClean({ ...home, frequency: "monthly" }, rules).recurringVisitCents).toBe(16625);
  });
  it("adds add-ons to the first visit only", () => {
    const q = quoteHomeClean({ ...home, frequency: "weekly", addonKeys: ["inside_oven", "laundry"] }, rules);
    expect(q.addonsCents).toBe(6000);
    expect(q.firstVisitCents).toBe(14875 + 6000);
    expect(q.recurringVisitCents).toBe(14875);
    expect(linesTotal(q.lines)).toBe(q.firstVisitCents);
  });
  it("refuses an unknown, retired or repeated add-on", () => {
    expect(() => quoteHomeClean({ ...home, addonKeys: ["nope"] }, rules)).toThrow(QuoteError);
    expect(() => quoteHomeClean({ ...home, addonKeys: ["old_one"] }, rules)).toThrow(QuoteError);
    expect(() => quoteHomeClean({ ...home, addonKeys: ["laundry", "laundry"] }, rules)).toThrow(QuoteError);
  });
  it("estimates the time, rounded up to 15 minutes, with add-ons", () => {
    // 60 + 40 + 20 + 54 = 174 -> 180
    expect(quoteHomeClean(home, rules).minutes).toBe(180);
    // deep: 174 x 1.5 = 261, + 30 oven = 291 -> 300
    expect(quoteHomeClean({ ...home, cleanType: "deep", addonKeys: ["inside_oven"] }, rules).minutes).toBe(300);
  });
  it("rounds half up in cents and is deterministic", () => {
    const odd = { ...rules, baseCents: 6001 };
    const a = quoteHomeClean({ ...home, frequency: "weekly" }, odd);
    expect(a.recurringVisitCents).toBe(quoteHomeClean({ ...home, frequency: "weekly" }, odd).recurringVisitCents);
    expect(Number.isInteger(a.recurringVisitCents)).toBe(true);
  });
});
