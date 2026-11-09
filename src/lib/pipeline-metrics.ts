// Sales metrics and the cash forecast for commercial project work, as pure functions of plain facts (the
// loader in metrics-data.ts gathers them). Every derived figure carries its sample size and a "low sample"
// flag until MIN_CLOSED_BIDS_FOR_RATES bids have closed, because a rate from three bids is a guess.
// Nothing here is stored; the placeholders below are named so they can be confirmed or replaced.

import { addDays, nyDateString, percentOfCents } from "@/lib/format";
import { MIN_CLOSED_BIDS_FOR_RATES, weightedValueCents, type ValuedLead } from "@/lib/pipeline";

export type BidOutcome = "won" | "lost" | "open";
/** A bid that has gone out (it has a sent date), with how its opportunity ended. */
export type BidFact = { sentAt: string; priceCents: number; outcome: BidOutcome; leadCreatedAt: string; closedAt: string | null };
export type ProjectFact = {
  contractCents: number;
  depositBps: number;
  status: "scheduled" | "in_progress" | "completed" | "cancelled";
  startsOn: string | null;
  endsOn: string | null;
  /** When the opportunity was won and when it first came in. */
  wonAt: string | null;
  leadCreatedAt: string;
  /** Cleaner pay plus project costs so far. */
  actualCostCents: number;
  /** Invoices that aren't void (subtotal after discount, before tax). */
  invoicedCents: number;
  depositInvoiced: boolean;
  finalInvoiced: boolean;
};

export type Metric = { value: number | null; sample: number; low: boolean };
export type MonthRevenue = { month: string; cents: number };
export type SalesMetrics = {
  closedBids: number;
  lowSample: boolean;
  bidsSent: { total: number; thisMonth: number };
  winRateCount: Metric;
  winRateValue: Metric;
  avgProjectValueCents: Metric;
  salesCycleDays: Metric;
  costPerWonProjectCents: Metric;
  profitPerProjectCents: Metric;
  /** Direct profit per project less the cost to win one. */
  profitAfterSellingCents: Metric;
  pipeline: { openCount: number; openValueCents: number; weightedCents: number };
  revenueByMonth: MonthRevenue[];
};

const median = (xs: number[]): number | null => {
  if (xs.length === 0) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
};
const days = (fromIso: string, toIso: string) => Math.max(Math.round((Date.parse(toIso) - Date.parse(fromIso)) / 86400000), 0);

export type SalesInput = {
  today: string;
  bids: BidFact[];
  projects: ProjectFact[];
  openLeads: ValuedLead[];
  /** Invoiced revenue by New York month (YYYY-MM-01), before tax, for the months with any. */
  revenueByMonth: MonthRevenue[];
  sellingMinutesPerBid: number;
  sellingRateCents: number;
};

/** The first day of the month `back` months before the month of `today`. */
export function monthStart(today: string, back = 0): string {
  const [y, m] = today.split("-").map(Number);
  const i = y * 12 + (m - 1) - back;
  return `${Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, "0")}-01`;
}

export function salesMetrics(i: SalesInput): SalesMetrics {
  const won = i.bids.filter((b) => b.outcome === "won");
  const lost = i.bids.filter((b) => b.outcome === "lost");
  const closed = won.length + lost.length;
  const low = closed < MIN_CLOSED_BIDS_FOR_RATES;
  const metric = (value: number | null, sample: number): Metric => ({ value, sample, low });
  const thisMonth = monthStart(i.today);

  const wonValue = won.reduce((t, b) => t + b.priceCents, 0);
  const closedValue = wonValue + lost.reduce((t, b) => t + b.priceCents, 0);
  const wonProjects = i.projects.filter((p) => p.status !== "cancelled");
  const avgProject = wonProjects.length ? Math.round(wonProjects.reduce((t, p) => t + p.contractCents, 0) / wonProjects.length) : null;
  const cycles = wonProjects.filter((p) => p.wonAt).map((p) => days(p.leadCreatedAt, p.wonAt as string));
  // All the selling time spent so far is the cost of the wins it produced.
  const sellingCostCents = Math.round((i.bids.length * i.sellingMinutesPerBid * i.sellingRateCents) / 60);
  const costPerWon = won.length ? Math.round(sellingCostCents / won.length) : null;
  const profits = wonProjects.map((p) => p.contractCents - p.actualCostCents);
  const profitPer = profits.length ? Math.round(profits.reduce((t, x) => t + x, 0) / profits.length) : null;

  const months = Array.from({ length: 6 }, (_, n) => monthStart(i.today, 5 - n));
  const open = i.openLeads.filter((l) => l.stage !== "won" && l.stage !== "lost");
  return {
    closedBids: closed,
    lowSample: low,
    bidsSent: { total: i.bids.length, thisMonth: i.bids.filter((b) => nyDateString(b.sentAt) >= thisMonth).length },
    winRateCount: metric(closed ? Math.round((won.length * 10000) / closed) : null, closed),
    winRateValue: metric(closedValue ? Math.round((wonValue * 10000) / closedValue) : null, closed),
    avgProjectValueCents: metric(avgProject, wonProjects.length),
    salesCycleDays: metric(median(cycles), cycles.length),
    costPerWonProjectCents: metric(costPerWon, won.length),
    profitPerProjectCents: metric(profitPer, profits.length),
    profitAfterSellingCents: metric(profitPer !== null && costPerWon !== null ? profitPer - costPerWon : null, Math.min(profits.length, won.length)),
    pipeline: {
      openCount: open.length,
      openValueCents: open.reduce((t, l) => t + (l.expectedValueCents ?? 0), 0),
      weightedCents: open.reduce((t, l) => t + weightedValueCents(l), 0),
    },
    revenueByMonth: months.map((m) => ({ month: m, cents: i.revenueByMonth.find((r) => r.month === m)?.cents ?? 0 })),
  };
}

// ---------------------------------------------------------------- cash forecast

/** PLACEHOLDER: days between sending an invoice for a milestone and being paid, when it has no due date yet. */
export const PAYMENT_LAG_DAYS = 14;
/** PLACEHOLDER: days from now until an open bid is decided and its deposit is paid, for the weighted pipeline. */
export const PIPELINE_LAG_DAYS = 45;
export const DEFAULT_DEPOSIT_BPS = 3000;

export type ForecastInput = {
  today: string;
  onHandCents: number;
  bufferCents: number;
  monthlyFixedCostsCents: number;
  /** Sent invoices with a balance still to collect. */
  invoices: { dueOn: string | null; balanceCents: number }[];
  projects: ProjectFact[];
  openLeads: ValuedLead[];
  /** Payouts that are drafted or approved but not paid. */
  payoutsOwedCents: number;
};
export type ForecastBand = {
  label: "30 days" | "60 days" | "90 days";
  fromDay: number;
  toDay: number;
  startCents: number;
  invoicesCents: number;
  milestonesCents: number;
  pipelineCents: number;
  payoutsCents: number;
  fixedCostsCents: number;
  endCents: number;
  belowBuffer: boolean;
};
export type CashForecast = { bands: ForecastBand[]; bufferCents: number; alert: { label: ForecastBand["label"]; endCents: number } | null };

const dayOffset = (today: string, date: string) => Math.round((Date.parse(date) - Date.parse(today)) / 86400000);

export function cashForecast(i: ForecastInput): CashForecast {
  const inflows: { day: number; cents: number; kind: "invoices" | "milestones" | "pipeline" }[] = [];
  // Overdue and undated balances are expected in the first band.
  for (const inv of i.invoices) if (inv.balanceCents > 0) inflows.push({ day: Math.max(inv.dueOn ? dayOffset(i.today, inv.dueOn) : 0, 0), cents: inv.balanceCents, kind: "invoices" });

  // Milestones that aren't invoiced yet: the deposit when the project starts, the rest when it ends.
  for (const p of i.projects) {
    if (p.status === "cancelled" || p.status === "completed") continue;
    const deposit = percentOfCents(p.contractCents, p.depositBps);
    let invoiced = p.invoicedCents;
    if (!p.depositInvoiced && deposit > 0) {
      inflows.push({ day: Math.max(dayOffset(i.today, p.startsOn ?? i.today), 0) + PAYMENT_LAG_DAYS, cents: deposit, kind: "milestones" });
      invoiced += deposit;
    }
    const rest = p.contractCents - invoiced;
    if (!p.finalInvoiced && rest > 0) {
      const endsOn = p.endsOn ?? addDays(p.startsOn ?? i.today, 30);
      inflows.push({ day: Math.max(dayOffset(i.today, endsOn), 0) + PAYMENT_LAG_DAYS, cents: rest, kind: "milestones" });
    }
  }
  // Only the deposit share of the weighted pipeline: that is what arrives before the work is done.
  const weighted = i.openLeads.reduce((t, l) => t + weightedValueCents(l), 0);
  inflows.push({ day: PIPELINE_LAG_DAYS, cents: percentOfCents(weighted, DEFAULT_DEPOSIT_BPS), kind: "pipeline" });

  const labels = ["30 days", "60 days", "90 days"] as const;
  let balance = i.onHandCents;
  const bands = labels.map((label, n): ForecastBand => {
    const fromDay = n * 30 + (n === 0 ? 0 : 1);
    const toDay = (n + 1) * 30;
    const inBand = inflows.filter((f) => f.day >= fromDay && f.day <= toDay);
    const sumOf = (k: string) => inBand.filter((f) => f.kind === k).reduce((t, f) => t + f.cents, 0);
    const payoutsCents = n === 0 ? i.payoutsOwedCents : 0;
    const startCents = balance;
    const invoicesCents = sumOf("invoices");
    const milestonesCents = sumOf("milestones");
    const pipelineCents = sumOf("pipeline");
    balance = startCents + invoicesCents + milestonesCents + pipelineCents - payoutsCents - i.monthlyFixedCostsCents;
    return { label, fromDay, toDay, startCents, invoicesCents, milestonesCents, pipelineCents, payoutsCents, fixedCostsCents: i.monthlyFixedCostsCents, endCents: balance, belowBuffer: balance < i.bufferCents };
  });
  const first = bands.find((b) => b.belowBuffer);
  return { bands, bufferCents: i.bufferCents, alert: first ? { label: first.label, endCents: first.endCents } : null };
}
