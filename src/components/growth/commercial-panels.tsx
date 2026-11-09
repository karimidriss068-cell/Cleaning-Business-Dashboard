import { formatCents } from "@/lib/format";
import type { CashForecast, Metric, SalesMetrics } from "@/lib/pipeline-metrics";
import { MIN_CLOSED_BIDS_FOR_RATES } from "@/lib/pipeline";
import { BarChart } from "@/components/system/bar-chart";
import { GlassPanel } from "@/components/system/glass-panel";
import { StatusPill } from "@/components/system/status-pill";
import { monthShort } from "@/lib/payouts";

const usd = (c: number | null) => (c === null ? "—" : formatCents(c, { hideZeroCents: true }));
const pctOf = (bps: number | null) => (bps === null ? "—" : `${(bps / 100).toFixed(bps % 100 === 0 ? 0 : 1)}%`);

function Cell({ label, value, metric, unit, testid }: { label: string; value: string; metric?: Metric; unit?: string; testid: string }) {
  return (
    <div className="flex flex-col gap-1" data-testid={testid}>
      <span className="text-[12px] font-medium text-ink-muted">{label}</span>
      <span className="font-heading text-2xl leading-8 font-medium text-ink tabular">{value}</span>
      {metric ? (
        <span className="flex flex-wrap items-center gap-2 text-[12px] text-ink-muted">
          <span className="tabular">{metric.sample} {unit ?? "bids"}</span>
          {metric.low ? <StatusPill tone="warning">Low sample</StatusPill> : null}
        </span>
      ) : null}
    </div>
  );
}

/** Sales numbers for commercial bids. Rates stay flagged "low sample" until 10 bids have closed. */
export function SalesMetricsPanel({ m, sellingMinutesPerBid, sellingRateCents }: { m: SalesMetrics; sellingMinutesPerBid: number; sellingRateCents: number }) {
  return (
    <div className="space-y-4" data-testid="sales-metrics">
      <GlassPanel as="section" aria-labelledby="sales-metrics-h" className="space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 id="sales-metrics-h" className="font-heading text-base font-medium text-ink">Bids and wins</h3>
          <span className="text-[12px] text-ink-muted tabular" data-testid="closed-bids">{m.closedBids} of {MIN_CLOSED_BIDS_FOR_RATES} closed bids needed for solid rates{m.lowSample ? "" : " (reached)"}</span>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-5 md:grid-cols-4">
          <Cell testid="m-bids-sent" label="Bids sent" value={String(m.bidsSent.total)} />
          <Cell testid="m-win-count" label="Win rate (count)" value={pctOf(m.winRateCount.value)} metric={m.winRateCount} />
          <Cell testid="m-win-value" label="Win rate (value)" value={pctOf(m.winRateValue.value)} metric={m.winRateValue} />
          <Cell testid="m-avg-project" label="Average project value" value={usd(m.avgProjectValueCents.value)} metric={m.avgProjectValueCents} unit="projects" />
          <Cell testid="m-cycle" label="Sales cycle (lead to won)" value={m.salesCycleDays.value === null ? "—" : `${m.salesCycleDays.value} days`} metric={m.salesCycleDays} unit="wins" />
          <Cell testid="m-cost-won" label="Cost per won project" value={usd(m.costPerWonProjectCents.value)} metric={m.costPerWonProjectCents} unit="wins" />
          <Cell testid="m-profit" label="Profit per project" value={usd(m.profitPerProjectCents.value)} metric={m.profitPerProjectCents} unit="projects" />
          <Cell testid="m-profit-after" label="Profit after cost to win" value={usd(m.profitAfterSellingCents.value)} metric={m.profitAfterSellingCents} unit="wins" />
        </div>
        <p className="text-[12px] text-ink-muted">
          Cost to win counts {sellingMinutesPerBid / 60} hours of your time per bid sent at {usd(sellingRateCents)} an hour, spread over the wins. Both are placeholders to confirm; the hours are set under Growth settings and the rate under Pricing rules. Profit is direct only (contract less cleaner pay and project costs).
        </p>
      </GlassPanel>
      <div className="grid gap-4 lg:grid-cols-2">
        <GlassPanel as="section" aria-labelledby="pipe-h" className="space-y-3 p-5" data-testid="pipeline-weighted">
          <h3 id="pipe-h" className="font-heading text-base font-medium text-ink">Open pipeline</h3>
          <p className="font-heading text-2xl text-ink tabular">{usd(m.pipeline.weightedCents)} <span className="text-sm font-normal text-ink-muted">weighted</span></p>
          <p className="text-[13px] text-ink-muted tabular">{usd(m.pipeline.openValueCents)} across {m.pipeline.openCount} open {m.pipeline.openCount === 1 ? "opportunity" : "opportunities"}. Win chances are stage placeholders until bids close.</p>
        </GlassPanel>
        <GlassPanel as="section" aria-labelledby="rev-h" className="space-y-3 p-5" data-testid="revenue-by-month">
          <h3 id="rev-h" className="font-heading text-base font-medium text-ink">Invoiced per month</h3>
          <BarChart values={m.revenueByMonth.map((r) => r.cents)} labels={m.revenueByMonth.map((r) => monthShort(r.month))} format="dollars-short" height={140} ariaLabel="Project revenue invoiced per month, last six months" />
        </GlassPanel>
      </div>
    </div>
  );
}

/** What the bank balance does over the next 30, 60 and 90 days, and whether it dips under the buffer. */
export function CashForecastPanel({ forecast }: { forecast: CashForecast }) {
  return (
    <GlassPanel as="section" aria-labelledby="cashf-h" className="space-y-4 p-5" data-testid="cash-forecast">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="cashf-h" className="font-heading text-base font-medium text-ink">Cash forecast</h3>
        {forecast.alert ? <StatusPill tone="danger">Under the buffer by {forecast.alert.label}</StatusPill> : <StatusPill tone="success">Stays above the buffer</StatusPill>}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] text-sm tabular">
          <thead>
            <tr className="text-left text-[12px] text-ink-muted">
              <th className="py-1.5 pr-3 font-medium"> </th>
              {forecast.bands.map((b) => <th key={b.label} className="py-1.5 pr-3 text-right font-medium" scope="col">{b.label}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline">
            {[
              ["Invoices due", (b: CashForecast["bands"][number]) => b.invoicesCents],
              ["Milestones not invoiced yet", (b: CashForecast["bands"][number]) => b.milestonesCents],
              ["Weighted pipeline (deposits)", (b: CashForecast["bands"][number]) => b.pipelineCents],
              ["Payouts owed", (b: CashForecast["bands"][number]) => -b.payoutsCents],
              ["Fixed costs", (b: CashForecast["bands"][number]) => -b.fixedCostsCents],
            ].map(([label, f]) => (
              <tr key={label as string}>
                <th scope="row" className="py-1.5 pr-3 text-left font-normal text-ink-muted">{label as string}</th>
                {forecast.bands.map((b) => <td key={b.label} className="py-1.5 pr-3 text-right">{usd((f as (b: CashForecast["bands"][number]) => number)(b))}</td>)}
              </tr>
            ))}
            <tr>
              <th scope="row" className="py-2 pr-3 text-left font-medium text-ink">Cash at the end</th>
              {forecast.bands.map((b) => (
                <td key={b.label} className="py-2 pr-3 text-right font-medium text-ink" data-testid={`forecast-end-${b.toDay}`} data-below={b.belowBuffer ? "true" : "false"}>
                  {usd(b.endCents)} {b.belowBuffer ? <span className="text-[12px] text-danger-text">(under buffer)</span> : null}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      <p className="text-[12px] text-ink-muted">
        Buffer {usd(forecast.bufferCents)}. Unpaid invoices land on their due date (overdue ones in the first 30 days). Milestones not yet invoiced are expected about 14 days after the project starts (deposit) or ends (the rest). Only the deposit share of the weighted pipeline is counted, about 45 days out. Both timings are placeholders. Payouts are what is drafted or approved but unpaid; fixed costs are the monthly figure from Growth settings.
      </p>
    </GlassPanel>
  );
}
