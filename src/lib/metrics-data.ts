import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { SHOWN_SERVICE_TYPES } from "@/config/business";
import { nyToday } from "@/lib/format";
import { loadProjectFacts } from "@/lib/projects-data";
import { cashForecast, salesMetrics, type BidFact, type CashForecast, type MonthRevenue, type SalesMetrics } from "@/lib/pipeline-metrics";
import type { LeadStage } from "@/lib/status";

type Db = SupabaseClient<Database>;
export type CommercialMetrics = {
  sales: SalesMetrics;
  /** Null when cash isn't visible (not owner/admin) or the growth settings aren't there. */
  forecast: CashForecast | null;
  sellingMinutesPerBid: number;
  sellingRateCents: number;
};

const must = <T>(r: { data: T | null; error: { message: string } | null }, what: string): T => {
  if (r.error) throw new Error(`${what} query failed: ${r.error.message}`);
  return r.data as T;
};

/**
 * Sales metrics and the cash forecast for commercial work. Owner and admin only: every table read here is
 * closed to others by RLS, so for anyone else this returns empty facts rather than numbers.
 */
export async function loadCommercialMetrics(db: Db, onHandCents: number | null): Promise<CommercialMetrics> {
  const today = nyToday();
  const [bidRows, openRows, invoiceRows, payoutRows, rules, settings, projects] = await Promise.all([
    db.from("bids").select("sent_at, current_version, bid_versions(version, price_cents), lead:leads(stage, created_at, closed_at, service_type)").not("sent_at", "is", null).limit(1000),
    db.from("leads").select("stage, expected_value_cents, win_probability_bps").in("service_type", [...SHOWN_SERVICE_TYPES]).not("stage", "in", "(won,lost)").limit(1000),
    db.from("invoices").select("status, issued_on, due_on, subtotal_cents, discount_cents, total_cents, amount_paid_cents").not("project_id", "is", null).limit(2000),
    db.from("payouts").select("total_cents").in("status", ["draft", "approved"]),
    db.from("pricing_rules").select("selling_rate_cents").maybeSingle(),
    db.from("growth_settings").select("selling_minutes_per_bid, min_buffer_cents, monthly_fixed_costs_cents").maybeSingle(),
    loadProjectFacts(db),
  ]);

  const bids: BidFact[] = (must(bidRows, "Bids") as unknown as { sent_at: string; current_version: number; bid_versions: { version: number; price_cents: number }[]; lead: { stage: LeadStage; created_at: string; closed_at: string | null; service_type: string } | null }[])
    .filter((b) => b.lead && (SHOWN_SERVICE_TYPES as readonly string[]).includes(b.lead.service_type))
    .map((b) => ({
      sentAt: b.sent_at,
      priceCents: Number(b.bid_versions.find((v) => v.version === b.current_version)?.price_cents ?? 0),
      outcome: b.lead?.stage === "won" ? "won" : b.lead?.stage === "lost" ? "lost" : "open",
      leadCreatedAt: b.lead?.created_at ?? b.sent_at,
      closedAt: b.lead?.closed_at ?? null,
    }));
  const openLeads = must(openRows, "Pipeline").map((l) => ({ stage: l.stage as LeadStage, expectedValueCents: l.expected_value_cents === null ? null : Number(l.expected_value_cents), winProbabilityBps: l.win_probability_bps }));
  const invoices = must(invoiceRows, "Invoices");
  const live = invoices.filter((i) => i.status !== "draft" && i.status !== "void");

  const byMonth = new Map<string, number>();
  for (const i of live) {
    const month = `${(i.issued_on ?? today).slice(0, 7)}-01`;
    byMonth.set(month, (byMonth.get(month) ?? 0) + Number(i.subtotal_cents) - Number(i.discount_cents));
  }
  const revenueByMonth: MonthRevenue[] = [...byMonth].map(([month, cents]) => ({ month, cents }));

  const sellingRateCents = Number(rules.data?.selling_rate_cents ?? 4000);
  const s = settings.data;
  const sellingMinutesPerBid = Number(s?.selling_minutes_per_bid ?? 180);
  const sales = salesMetrics({ today, bids, projects, openLeads, revenueByMonth, sellingMinutesPerBid, sellingRateCents });
  const forecast =
    onHandCents !== null && s
      ? cashForecast({
          today,
          onHandCents,
          bufferCents: Number(s.min_buffer_cents),
          monthlyFixedCostsCents: Number(s.monthly_fixed_costs_cents),
          invoices: live
            .filter((i) => i.status === "sent" || i.status === "partially_paid" || i.status === "overdue")
            .map((i) => ({ dueOn: i.due_on, balanceCents: Number(i.total_cents) - Number(i.amount_paid_cents) })),
          projects,
          openLeads,
          payoutsOwedCents: must(payoutRows, "Payouts").reduce((t, p) => t + Number(p.total_cents), 0),
        })
      : null;
  return { sales, forecast, sellingMinutesPerBid, sellingRateCents };
}
