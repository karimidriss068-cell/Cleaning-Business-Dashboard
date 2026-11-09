import { describe, expect, it } from "vitest";
import { cashForecast, monthStart, salesMetrics, type BidFact, type ProjectFact } from "@/lib/pipeline-metrics";

const bid = (outcome: BidFact["outcome"], priceCents: number, sentAt = "2026-11-02T15:00:00Z"): BidFact => ({ sentAt, priceCents, outcome, leadCreatedAt: "2026-10-01T15:00:00Z", closedAt: outcome === "open" ? null : "2026-11-06T15:00:00Z" });
const project = (o: Partial<ProjectFact> = {}): ProjectFact => ({
  contractCents: 1000000, depositBps: 3000, status: "scheduled", startsOn: null, endsOn: null, wonAt: "2026-10-11T15:00:00Z", leadCreatedAt: "2026-10-01T15:00:00Z",
  actualCostCents: 700000, invoicedCents: 0, depositInvoiced: false, finalInvoiced: false, ...o,
});
const base = { today: "2026-11-08", openLeads: [], revenueByMonth: [], sellingMinutesPerBid: 180, sellingRateCents: 4000 };

describe("salesMetrics", () => {
  it("says nothing when there are no bids", () => {
    const m = salesMetrics({ ...base, bids: [], projects: [] });
    expect(m.winRateCount).toEqual({ value: null, sample: 0, low: true });
    expect(m.costPerWonProjectCents.value).toBeNull();
    expect(m.revenueByMonth).toHaveLength(6);
  });
  it("win rate by count and by value, flagged low under 10 closed bids", () => {
    const m = salesMetrics({ ...base, bids: [bid("won", 1000000), bid("lost", 3000000), bid("lost", 1000000), bid("open", 500000)], projects: [project()] });
    expect(m.closedBids).toBe(3);
    expect(m.winRateCount).toEqual({ value: 3333, sample: 3, low: true });
    expect(m.winRateValue.value).toBe(2000);
    expect(m.bidsSent).toEqual({ total: 4, thisMonth: 4 });
  });
  it("drops the low flag at 10 closed bids", () => {
    const bids = [...Array.from({ length: 4 }, () => bid("won", 100)), ...Array.from({ length: 6 }, () => bid("lost", 100))];
    const m = salesMetrics({ ...base, bids, projects: [] });
    expect(m.lowSample).toBe(false);
    expect(m.winRateCount).toEqual({ value: 4000, sample: 10, low: false });
  });
  it("cost per won project spreads all selling time over the wins", () => {
    // 4 bids x 3 h x $40 = $480 over 2 wins
    const m = salesMetrics({ ...base, bids: [bid("won", 1), bid("won", 1), bid("lost", 1), bid("open", 1)], projects: [project(), project()] });
    expect(m.costPerWonProjectCents.value).toBe(24000);
    expect(m.profitPerProjectCents.value).toBe(300000);
    expect(m.profitAfterSellingCents.value).toBe(276000);
  });
  it("sales cycle is the median days from lead to won and avg project value ignores cancelled", () => {
    const m = salesMetrics({ ...base, bids: [bid("won", 1)], projects: [project(), project({ wonAt: "2026-10-31T15:00:00Z", contractCents: 2000000 }), project({ status: "cancelled", contractCents: 9 })] });
    expect(m.salesCycleDays).toEqual({ value: 20, sample: 2, low: true });
    expect(m.avgProjectValueCents.value).toBe(1500000);
  });
  it("fills six months of revenue and weights the open pipeline", () => {
    const m = salesMetrics({
      ...base, bids: [], projects: [], revenueByMonth: [{ month: "2026-11-01", cents: 500 }],
      openLeads: [{ stage: "quoted", expectedValueCents: 1000000, winProbabilityBps: null }, { stage: "won", expectedValueCents: 5, winProbabilityBps: null }],
    });
    expect(m.revenueByMonth.map((r) => r.month)).toEqual(["2026-06-01", "2026-07-01", "2026-08-01", "2026-09-01", "2026-10-01", "2026-11-01"]);
    expect(m.revenueByMonth[5].cents).toBe(500);
    expect(m.pipeline).toEqual({ openCount: 1, openValueCents: 1000000, weightedCents: 250000 });
  });
  it("monthStart crosses a year", () => expect(monthStart("2026-02-10", 3)).toBe("2025-11-01"));
});

describe("cashForecast", () => {
  const f = { today: "2026-11-08", onHandCents: 1000000, bufferCents: 500000, monthlyFixedCostsCents: 100000, invoices: [], projects: [], openLeads: [], payoutsOwedCents: 0 };
  it("with nothing coming in, fixed costs run it down band by band", () => {
    const c = cashForecast(f);
    expect(c.bands.map((b) => b.endCents)).toEqual([900000, 800000, 700000]);
    expect(c.alert).toBeNull();
  });
  it("alerts at the first band that ends under the buffer", () => {
    const c = cashForecast({ ...f, onHandCents: 650000, payoutsOwedCents: 50000 });
    expect(c.bands.map((b) => b.endCents)).toEqual([500000, 400000, 300000]);
    expect(c.alert).toEqual({ label: "60 days", endCents: 400000 });
  });
  it("puts overdue and dated invoices in their bands", () => {
    const c = cashForecast({ ...f, invoices: [{ dueOn: "2026-11-01", balanceCents: 10000 }, { dueOn: "2026-12-20", balanceCents: 20000 }, { dueOn: "2027-01-20", balanceCents: 30000 }, { dueOn: "2027-06-01", balanceCents: 99 }] });
    expect(c.bands.map((b) => b.invoicesCents)).toEqual([10000, 20000, 30000]);
  });
  it("schedules uninvoiced deposit and final from the project dates", () => {
    const c = cashForecast({ ...f, projects: [project({ startsOn: "2026-11-10", endsOn: "2026-12-10" })] });
    // deposit 300k at day 2 + 14, final 700k at day 32 + 14
    expect(c.bands.map((b) => b.milestonesCents)).toEqual([300000, 700000, 0]);
  });
  it("skips milestones already invoiced, cancelled and completed projects", () => {
    const c = cashForecast({ ...f, projects: [project({ depositInvoiced: true, finalInvoiced: true }), project({ status: "cancelled" }), project({ status: "completed" })] });
    expect(c.bands.every((b) => b.milestonesCents === 0)).toBe(true);
  });
  it("counts only the deposit share of the weighted pipeline, in the 60-day band", () => {
    const c = cashForecast({ ...f, openLeads: [{ stage: "quoted", expectedValueCents: 1000000, winProbabilityBps: null }] });
    expect(c.bands.map((b) => b.pipelineCents)).toEqual([0, 75000, 0]);
  });
});
