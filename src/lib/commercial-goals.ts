// Goal math for commercial project work: how many wins and bids a revenue or profit target takes, and what would
// have to change when it doesn't fit. Pure and deterministic. Every assumption is an editable PLACEHOLDER until
// real bids close; nothing here is a forecast of what will happen.

export type GoalAssumptions = {
  avgProjectValueCents: number;
  /** Share of bids sent that are won, in basis points. */
  winRateBps: number;
  /** What is left of revenue as net profit, in basis points. */
  netMarginBps: number;
  /** Bids the owner plans to send in a month. */
  bidsPerMonth: number;
  sellingHoursPerWeek: number;
  sellingMinutesPerBid: number;
};

const WEEKS_PER_MONTH = 52 / 12;
const ceilDiv = (a: number, b: number) => (b <= 0 ? 0 : Math.ceil(a / b));

/** Hours a month the owner can spend selling. */
export const sellingHoursPerMonth = (a: Pick<GoalAssumptions, "sellingHoursPerWeek">): number => Math.round(a.sellingHoursPerWeek * WEEKS_PER_MONTH * 10) / 10;
/** The most bids a month those hours allow. */
export const bidCapacityPerMonth = (a: Pick<GoalAssumptions, "sellingHoursPerWeek" | "sellingMinutesPerBid">): number =>
  a.sellingMinutesPerBid <= 0 ? Infinity : Math.floor((a.sellingHoursPerWeek * WEEKS_PER_MONTH * 60) / a.sellingMinutesPerBid);

export type MonthNeeds = { winsNeeded: number; winsToGo: number; bidsNeeded: number; bidsToGo: number };
/** This month: wins and bids the milestone takes, and what is left after the ones already done. */
export function monthNeeds(milestoneCents: number, winsSoFar: number, bidsSoFar: number, a: GoalAssumptions): MonthNeeds {
  const winsNeeded = ceilDiv(milestoneCents, a.avgProjectValueCents);
  const bidsNeeded = Math.ceil((winsNeeded * 10000) / a.winRateBps);
  return { winsNeeded, winsToGo: Math.max(winsNeeded - winsSoFar, 0), bidsNeeded, bidsToGo: Math.max(bidsNeeded - bidsSoFar, 0) };
}

export type TargetKind = "revenue" | "profit";
export type WhatItTakes = {
  kind: TargetKind;
  targetCents: number;
  /** Revenue a month the target needs (for profit: target divided by the net margin). */
  revenueCents: number;
  wins: number;
  bids: number;
  sellingHours: number;
  /** Selling hours needed as a multiple of the hours available (1 = exactly enough). */
  capacityMultiple: number;
  fitsCapacity: boolean;
  /** Bids the available selling time allows, and the wins that would give at the assumed win rate. */
  capacityBids: number;
  /** At the planned bids a month: wins and revenue expected, and the win rate needed to hit the target (null = over 100%, not possible). */
  atPlan: { wins: number; revenueCents: number; profitCents: number; winRateNeededBps: number | null; projectValueNeededCents: number };
  /** At the most bids the hours allow: the win rate or project size that would hit the target. */
  atCapacity: { winRateNeededBps: number | null; projectValueNeededCents: number };
};

export function whatItTakes(kind: TargetKind, targetCents: number, a: GoalAssumptions): WhatItTakes {
  const revenueCents = kind === "profit" ? Math.ceil((targetCents * 10000) / a.netMarginBps) : targetCents;
  const wins = ceilDiv(revenueCents, a.avgProjectValueCents);
  const bids = Math.ceil((wins * 10000) / a.winRateBps);
  const sellingHours = Math.round(((bids * a.sellingMinutesPerBid) / 60) * 10) / 10;
  const available = sellingHoursPerMonth(a);
  const capacityBids = bidCapacityPerMonth(a);
  const expectedWins = Math.round(((a.bidsPerMonth * a.winRateBps) / 10000) * 100) / 100;
  const expectedRevenue = Math.round(expectedWins * a.avgProjectValueCents);
  const rate = (needWins: number, bidCount: number) => {
    if (bidCount <= 0 || !Number.isFinite(bidCount)) return null;
    const bps = Math.ceil((needWins * 10000) / bidCount);
    return bps > 10000 ? null : bps;
  };
  // Project size that reaches the revenue with the bids and win rate given.
  const size = (bidCount: number) => (Number.isFinite(bidCount) && bidCount > 0 ? Math.ceil((revenueCents * 10000) / (bidCount * a.winRateBps)) : 0);
  return {
    kind,
    targetCents,
    revenueCents,
    wins,
    bids,
    sellingHours,
    capacityMultiple: available > 0 ? Math.round((sellingHours / available) * 10) / 10 : 0,
    fitsCapacity: sellingHours <= available,
    capacityBids,
    atPlan: {
      wins: expectedWins,
      revenueCents: expectedRevenue,
      profitCents: Math.round((expectedRevenue * a.netMarginBps) / 10000),
      winRateNeededBps: rate(wins, a.bidsPerMonth),
      projectValueNeededCents: size(a.bidsPerMonth),
    },
    atCapacity: { winRateNeededBps: rate(wins, capacityBids), projectValueNeededCents: size(capacityBids) },
  };
}
