import { describe, expect, it } from "vitest";
import { bidCapacityPerMonth, monthNeeds, sellingHoursPerMonth, whatItTakes, type GoalAssumptions } from "@/lib/commercial-goals";

const a: GoalAssumptions = { avgProjectValueCents: 750000, winRateBps: 2500, netMarginBps: 3000, bidsPerMonth: 6, sellingHoursPerWeek: 12, sellingMinutesPerBid: 180 };

describe("monthNeeds", () => {
  it("$10k at $7,500 takes 2 wins and 8 bids at 25%", () => {
    expect(monthNeeds(1000000, 0, 0, a)).toEqual({ winsNeeded: 2, winsToGo: 2, bidsNeeded: 8, bidsToGo: 8 });
  });
  it("subtracts what is done and never goes negative", () => {
    expect(monthNeeds(1000000, 1, 3, a)).toEqual({ winsNeeded: 2, winsToGo: 1, bidsNeeded: 8, bidsToGo: 5 });
    expect(monthNeeds(1000000, 5, 20, a)).toMatchObject({ winsToGo: 0, bidsToGo: 0 });
  });
  it("a zero milestone needs nothing", () => expect(monthNeeds(0, 0, 0, a)).toMatchObject({ winsNeeded: 0, bidsNeeded: 0 }));
});

describe("capacity", () => {
  it("12 hours a week is about 52 hours a month and 17 bids at 3 hours each", () => {
    expect(sellingHoursPerMonth(a)).toBe(52);
    expect(bidCapacityPerMonth(a)).toBe(17);
  });
  it("zero minutes per bid means no limit", () => expect(bidCapacityPerMonth({ ...a, sellingMinutesPerBid: 0 })).toBe(Infinity));
});

describe("whatItTakes", () => {
  it("$10k revenue fits the owner's time", () => {
    const r = whatItTakes("revenue", 1000000, a);
    expect(r).toMatchObject({ revenueCents: 1000000, wins: 2, bids: 8, sellingHours: 24, fitsCapacity: true });
    expect(r.atPlan.wins).toBe(1.5);
    expect(r.atPlan.revenueCents).toBe(1125000);
    expect(r.atPlan.winRateNeededBps).toBe(3334);
  });
  it("$50k net profit at 30% is about $166,667 revenue and does not fit", () => {
    const r = whatItTakes("profit", 5000000, a);
    expect(r.revenueCents).toBe(16666667);
    expect(r.wins).toBe(23);
    expect(r.bids).toBe(92);
    expect(r.sellingHours).toBe(276);
    expect(r.fitsCapacity).toBe(false);
    expect(r.capacityMultiple).toBe(5.3);
  });
  it("says a win rate over 100% is not possible and gives the project size instead", () => {
    const r = whatItTakes("profit", 5000000, a);
    expect(r.atPlan.winRateNeededBps).toBeNull();
    expect(r.atCapacity.winRateNeededBps).toBeNull();
    // 17 bids at 25% = 4.25 wins -> each project would have to be about $39k
    expect(r.atCapacity.projectValueNeededCents).toBe(Math.ceil((16666667 * 10000) / (17 * 2500)));
  });
  it("finds the win rate needed at capacity when it is possible", () => {
    const r = whatItTakes("revenue", 3000000, a);
    expect(r.wins).toBe(4);
    expect(r.atCapacity.winRateNeededBps).toBe(2353);
  });
});
