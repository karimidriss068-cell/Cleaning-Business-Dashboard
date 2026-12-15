// The instant quote for a home cleaning, as a pure function of what the customer chose and the owner's prices.
// This is the one copy of the math: the booking page shows it, the server recomputes it from the saved prices
// before taking a booking, and the database only checks that the lines add up and the prices are still current.
// Money is integer cents, rounded half up per step (percentOfCents); nothing here knows a place or a tax rate.

import { percentOfCents } from "@/lib/format";
import type { CleanType, Frequency, HomePricingRules, HomeQuoteInput } from "@/lib/schemas/home-pricing";

export type QuoteLine = { kind: "size" | "clean_type" | "minimum" | "discount" | "addon"; label: string; cents: number };
export type HomeQuote = {
  lines: QuoteLine[];
  /** One visit's cleaning, after the clean type, the minimum and the regular-visit discount (no add-ons). */
  cleaningCents: number;
  addonsCents: number;
  /** What the first visit costs: the cleaning plus the add-ons (add-ons are for the first visit only). */
  firstVisitCents: number;
  /** What each later visit costs, or null for a one-time clean. */
  recurringVisitCents: number | null;
  /** How long the first visit takes, rounded up to 15 minutes. */
  minutes: number;
};

export class QuoteError extends Error {}

const typeBps = (r: HomePricingRules, t: CleanType): number => ({ standard: r.standardBps, deep: r.deepBps, move_out: r.moveOutBps, post_renovation: r.postRenovationBps })[t];
const discountBps = (r: HomePricingRules, f: Frequency): number => ({ one_time: 0, weekly: r.discountWeeklyBps, biweekly: r.discountBiweeklyBps, monthly: r.discountMonthlyBps })[f];
const typeWord: Record<CleanType, string> = { standard: "Standard clean", deep: "Deep clean", move_out: "Move-in or move-out clean", post_renovation: "Post-renovation clean" };
const freqWord: Record<Frequency, string> = { one_time: "", weekly: "weekly", biweekly: "every 2 weeks", monthly: "every 4 weeks" };
const pctText = (bps: number) => `${(bps / 100).toFixed(bps % 100 === 0 ? 0 : 1)}%`;
/** Half a bathroom's price, rounded half up, for each half. */
const halves = (cents: number, h: number) => Math.floor((cents * h + 1) / 2);

export function quoteHomeClean(input: HomeQuoteInput, rules: HomePricingRules): HomeQuote {
  const addons = input.addonKeys.map((k) => {
    const a = rules.addons.find((x) => x.key === k && x.active);
    if (!a) throw new QuoteError(`That add-on isn't available: ${k}`);
    return a;
  });
  if (new Set(input.addonKeys).size !== input.addonKeys.length) throw new QuoteError("Each add-on can be chosen once");

  const size = rules.baseCents + input.beds * rules.perBedroomCents + halves(rules.perBathroomCents, input.bathsHalves) + Math.floor(input.sqft / 100) * rules.per100SqftCents;
  const bps = typeBps(rules, input.cleanType);
  const typed = percentOfCents(size, bps);
  const lines: QuoteLine[] = [{ kind: "size", label: "Your home", cents: size }];
  if (typed !== size) lines.push({ kind: "clean_type", label: `${typeWord[input.cleanType]} (${(bps / 10000).toFixed(2).replace(/\.?0+$/, "")}x)`, cents: typed - size });
  let cleaning = typed;
  if (typed < rules.minimumVisitCents) {
    lines.push({ kind: "minimum", label: "Minimum visit price", cents: rules.minimumVisitCents - typed });
    cleaning = rules.minimumVisitCents;
  }
  const off = percentOfCents(cleaning, discountBps(rules, input.frequency));
  if (off > 0) lines.push({ kind: "discount", label: `Regular visits, ${freqWord[input.frequency]} (${pctText(discountBps(rules, input.frequency))} off)`, cents: -off });
  cleaning -= off;
  for (const a of addons) lines.push({ kind: "addon", label: a.label, cents: a.priceCents });
  const addonsCents = addons.reduce((t, a) => t + a.priceCents, 0);

  const sizeMinutes = rules.baseMinutes + input.beds * rules.perBedroomMinutes + halves(rules.perBathroomMinutes, input.bathsHalves) + Math.floor(input.sqft / 100) * rules.per100SqftMinutes;
  const minutes = Math.ceil((percentOfCents(sizeMinutes, bps) + addons.reduce((t, a) => t + a.minutes, 0)) / 15) * 15;

  return { lines, cleaningCents: cleaning, addonsCents, firstVisitCents: cleaning + addonsCents, recurringVisitCents: input.frequency === "one_time" ? null : cleaning, minutes };
}

/** Whether the lines add up to the total shown. The database runs the same check on a booking's saved quote. */
export const linesTotal = (lines: QuoteLine[]): number => lines.reduce((t, l) => t + l.cents, 0);
