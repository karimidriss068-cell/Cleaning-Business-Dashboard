import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, CalendarX2, CheckCircle2, MessageSquareWarning, PhoneCall, Receipt, ShieldAlert, UserX } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { addDays, formatCalendarDate, formatCents, formatNyDate, formatNyTime, nyDateString, nyDayRangeUtc, nyToday } from "@/lib/format";
import { cumulative, dailySeries, dayRange, direction, median, minutesBetween, shortDuration, signedCount, signedPercent } from "@/lib/command-center";
import { coiTone, jobLabel, jobTone } from "@/lib/status";
import { loadFinanceMonths } from "@/lib/finance-data";
import { loadGrowthSnapshot } from "@/lib/growth-data";
import { GrowthCard } from "@/components/growth/growth-card";
import { FailedSyncsCard } from "@/components/ghl/failed-syncs-card";
import { loadSyncStatus } from "@/lib/ghl/status-data";
import { loadAiSummary } from "@/lib/ai/usage-data";
import { AiBudgetBanner } from "@/components/ai/budget-banner";
import { CashForecastBanner } from "@/components/growth/cash-forecast-banner";
import { loadCommercialMetrics } from "@/lib/metrics-data";
import { isCommercialEnabled } from "@/lib/business-profile";
import { ComplianceAlertsCard } from "@/components/compliance/compliance-alerts-card";
import { complianceAlerts } from "@/lib/compliance";
import { loadExpiringDocs } from "@/lib/compliance-data";
import { loadCommercialGoal } from "@/lib/commercial-goals-data";
import { balanceCents, invoiceNumberLabel } from "@/lib/invoices";
import { marginBps, monthShort } from "@/lib/payouts";
import { PageHeader } from "@/components/shell/page-header";
import { AnimatedNumber } from "@/components/system/animated-number";
import { StatTile } from "@/components/system/stat-tile";
import { ReplayDeck, ReplayProvider } from "@/components/vault/replay";
import { ReplayStatTile } from "@/components/vault/replay-tiles";
import { RevenueByChannelPanel } from "@/components/vault/money-panels";
import { loadReplay, loadChannelStream } from "@/lib/vault/replay-data";
import { StatusPill } from "@/components/system/status-pill";
import { EmptyState } from "@/components/system/empty-state";
import { DataTable } from "@/components/system/data-table";
import { AreaChart } from "@/components/system/area-chart";
import { BarChart } from "@/components/system/bar-chart";
import { GlassPanel } from "@/components/system/glass-panel";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Database } from "@/lib/supabase/database.types";
import { DemoAnalytics } from "@/components/analytics/demo-analytics";
import { prototypeRoutesEnabled } from "@/lib/flags";
import { KpiBand } from "@/components/command-center/kpi-band";
import { PipelineMap, type PipelineStage } from "@/components/command-center/pipeline-map";

export const metadata: Metadata = { title: "Command Center" };
export const dynamic = "force-dynamic";

type GoalMetric = Database["public"]["Enums"]["goal_metric"];
const GOAL_LABELS: Record<GoalMetric, string> = {
  google_reviews: "Google reviews",
  residential_jobs_completed: "Residential jobs completed",
  commercial_contracts_signed: "Commercial contracts signed",
  revenue_cents: "Revenue",
  jobs_completed: "Jobs completed",
  leads: "New leads",
  new_clients: "New clients",
  close_rate_bps: "Close rate",
  avg_first_response_minutes: "Average first response",
};

const dollars = (cents: number) => formatCents(Math.round(cents / 100) * 100, { hideZeroCents: true });
const stagger = (i: number) => ({ "--i": i }) as React.CSSProperties;

export default async function CommandCenterPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("role").eq("user_id", user.id).maybeSingle();
  if (profile?.role === "subcontractor") redirect("/my-jobs");
  if (!profile) {
    return (
      <div className="mx-auto w-full max-w-[1400px] px-4 py-6 md:px-6">
        <div className="glass-card rounded-md border">
          <EmptyState icon={UserX} title="Your login isn't on the team yet">
            You&apos;re signed in, but no team profile is linked to this account, so there&apos;s nothing to show. Ask the owner to add you.
          </EmptyState>
        </div>
      </div>
    );
  }

  const now = new Date();
  const today = nyToday(now);
  const monthStart = `${today.slice(0, 7)}-01`;
  const sparkStart = addDays(today, -13);
  const chartStart = addDays(today, -29);
  const windowStart = monthStart < chartStart ? monthStart : chartStart;
  const lastMonthStart = `${addDays(monthStart, -1).slice(0, 7)}-01`;
  const lastMonthSameDay = addDays(lastMonthStart, Number(today.slice(8, 10)) - 1);
  const todayRange = nyDayRangeUtc(today);
  const in30 = addDays(today, 30);

  // Owner/admin only: the status function refuses anyone else, and a hiccup here must not break the page.
  // The AI budget banner is the owner's alone.
  const aiSummary = profile.role === "owner" ? await loadAiSummary(supabase) : null;
  const ghlStatus = profile.role === "owner" || profile.role === "admin" ? await loadSyncStatus(supabase).catch(() => null) : null;

  const [jobsRes, lastMonthRes, leadsRes, openLeadsRes, waitingRes, invoicesRes, goalsRes, contractsRes, coiRes, followUpsRes, months, growth, byChannel] = await Promise.all([
    supabase
      .from("jobs")
      .select(
        "id, scheduled_start, scheduled_end, status, price_cents, account_id, contact:contacts(first_name, last_name), account:accounts(name), property:properties(borough), crew:crews(name), job_assignments(id, subcontractor:subcontractors(display_name))",
      )
      .gte("scheduled_start", nyDayRangeUtc(windowStart).start.toISOString())
      .lt("scheduled_start", nyDayRangeUtc(addDays(today, 7)).end.toISOString())
      .order("scheduled_start"),
    supabase
      .from("jobs")
      .select("price_cents")
      .eq("status", "completed")
      .gte("scheduled_start", nyDayRangeUtc(lastMonthStart).start.toISOString())
      .lt("scheduled_start", nyDayRangeUtc(lastMonthSameDay).end.toISOString()),
    supabase.from("leads").select("created_at, first_response_at").gte("created_at", nyDayRangeUtc(addDays(today, -29)).start.toISOString()),
    supabase.from("leads").select("id", { count: "exact", head: true }).in("stage", ["new", "site_visit", "quoted", "follow_up"]),
    supabase.from("leads").select("created_at").eq("stage", "new").is("first_response_at", null).order("created_at"),
    supabase
      .from("invoices")
      .select("id, invoice_number, total_cents, amount_paid_cents, due_on, contact:contacts(first_name, last_name), account:accounts(name)")
      .in("status", ["sent", "partially_paid", "overdue"])
      .order("due_on"),
    supabase.from("goals").select("id, metric, target_value, period_start, period_end").lte("period_start", today).gte("period_end", today),
    supabase
      .from("quotes")
      .select("id", { count: "exact", head: true })
      .not("account_id", "is", null)
      .gte("accepted_at", nyDayRangeUtc(monthStart).start.toISOString()),
    supabase.from("subcontractors").select("id, display_name, coi_expires_on").eq("status", "active").lte("coi_expires_on", in30).order("coi_expires_on"),
    supabase.from("leads").select("next_follow_up_on").in("stage", ["new", "site_visit", "quoted", "follow_up"]).lt("next_follow_up_on", today).order("next_follow_up_on"),
    loadFinanceMonths(supabase, 6),
    loadGrowthSnapshot(supabase),
    loadChannelStream(supabase, today),
  ]);

  const failed = [jobsRes, lastMonthRes, leadsRes, openLeadsRes, waitingRes, invoicesRes, goalsRes, contractsRes, coiRes, followUpsRes].find((r) => r.error);
  if (failed?.error) throw new Error(`Command Center query failed: ${failed.error.message}`);

  const commercialOn = await isCommercialEnabled();
  const commercialGoal = commercialOn ? await loadCommercialGoal(supabase) : null;
  const complianceDue = profile.role === "owner" || profile.role === "admin" ? await loadExpiringDocs(supabase).then((d) => complianceAlerts(d, today)).catch(() => []) : [];
  const replay = await loadReplay(supabase, today, growth.goal.milestones);
  const cashForecast = profile.role === "owner" || profile.role === "admin" ? await loadCommercialMetrics(supabase, growth.cash?.onHandCents ?? null).then((m) => m.forecast).catch(() => null) : null;
  const jobs = jobsRes.data ?? [];
  const live = jobs.filter((j) => j.status !== "cancelled");
  const sparkDays = dayRange(sparkStart, today);
  const monthDays = dayRange(monthStart, today);

  // Jobs today
  const todays = jobs.filter((j) => j.scheduled_start >= todayRange.start.toISOString() && j.scheduled_start < todayRange.end.toISOString());
  const todaysLive = todays.filter((j) => j.status !== "cancelled");
  const done = todaysLive.filter((j) => j.status === "completed").length;
  const jobsPerDay = dailySeries(live, (j) => j.scheduled_start, sparkDays);
  const lastWeekSameDay = jobsPerDay[sparkDays.indexOf(addDays(today, -7))] ?? 0;
  const jobsDelta = todaysLive.length - lastWeekSameDay;

  // Revenue this month (completed jobs)
  const completed = jobs.filter((j) => j.status === "completed");
  const revenueSeries = cumulative(dailySeries(completed, (j) => j.scheduled_start, monthDays, (j) => j.price_cents));
  const revenue = revenueSeries.at(-1) ?? 0;
  const lastMonthRevenue = (lastMonthRes.data ?? []).reduce((s, j) => s + j.price_cents, 0);
  const revenuePct = signedPercent(lastMonthRevenue, revenue);
  const chartDays = dayRange(chartStart, today);
  const revenue30 = dailySeries(completed, (j) => j.scheduled_start, chartDays, (j) => j.price_cents);
  const revenue30Total = revenue30.reduce((a, b) => a + b, 0);

  // Leads
  const leads = leadsRes.data ?? [];
  const newPerDay = dailySeries(leads, (l) => l.created_at, sparkDays);
  const thisWeek = newPerDay.slice(7).reduce((a, b) => a + b, 0);
  const lastWeek = newPerDay.slice(0, 7).reduce((a, b) => a + b, 0);
  const replyMedian = median(leads.filter((l) => l.first_response_at).map((l) => minutesBetween(l.created_at, l.first_response_at as string)));
  const waiting = waitingRes.data ?? [];

  // Money
  const openInvoices = invoicesRes.data ?? [];
  const outstanding = openInvoices.reduce((s, i) => s + balanceCents(i.total_cents ?? 0, i.amount_paid_cents), 0);
  const overdue = openInvoices.filter((i) => i.due_on !== null && i.due_on < today);
  const overdueCents = overdue.reduce((s, i) => s + balanceCents(i.total_cents ?? 0, i.amount_paid_cents), 0);
  const isAdmin = profile.role === "owner" || profile.role === "admin";
  const thisMonth = months.at(-1);
  const overdueList = overdue.slice(0, 5).map((i) => ({
    id: i.id,
    number: i.invoice_number,
    customer: i.account?.name ?? [i.contact?.first_name, i.contact?.last_name].filter(Boolean).join(" "),
    dueOn: i.due_on as string,
    balance: balanceCents(i.total_cents ?? 0, i.amount_paid_cents),
    daysLate: Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${i.due_on}T00:00:00Z`)) / 86400000),
  }));

  // Attention
  const unassigned = live.filter((j) => j.status === "scheduled" && j.scheduled_start >= now.toISOString() && j.job_assignments.length === 0);
  const followUps = followUpsRes.data ?? [];
  const coi = coiRes.data ?? [];
  const coiExpired = coi.filter((s) => coiTone(s.coi_expires_on, today, in30) === "danger");

  // Goals
  const residentialDone = completed.filter((j) => j.account_id === null && nyDateString(j.scheduled_start) >= monthStart).length;
  const actuals: Partial<Record<GoalMetric, number | null>> = {
    residential_jobs_completed: residentialDone,
    commercial_contracts_signed: contractsRes.count ?? 0,
    jobs_completed: completed.filter((j) => nyDateString(j.scheduled_start) >= monthStart).length,
    revenue_cents: revenue,
    google_reviews: null, // No reviews source connected yet.
  };

  const attention = [
    { key: "leads", show: waiting.length > 0, icon: MessageSquareWarning, href: "/leads", tone: "warning" as const,
      text: `${waiting.length} lead${waiting.length === 1 ? "" : "s"} waiting for a first reply`, meta: waiting[0] ? `oldest ${shortDuration(minutesBetween(waiting[0].created_at, now.toISOString()))}` : "" },
    { key: "followups", show: followUps.length > 0, icon: PhoneCall, href: "/leads", tone: "warning" as const,
      text: `${followUps.length} overdue follow-up${followUps.length === 1 ? "" : "s"}`, meta: followUps[0]?.next_follow_up_on ? `oldest due ${formatCalendarDate(followUps[0].next_follow_up_on)}` : "" },
    { key: "unassigned", show: unassigned.length > 0, icon: CalendarX2, href: "/schedule", tone: "warning" as const,
      text: `${unassigned.length} upcoming visit${unassigned.length === 1 ? "" : "s"} without a crew`, meta: "next 7 days" },
    { key: "overdue", show: overdue.length > 0, icon: Receipt, href: "/invoices", tone: "danger" as const,
      text: `${overdue.length} overdue invoice${overdue.length === 1 ? "" : "s"}`, meta: dollars(overdueCents) },
    { key: "coi", show: coi.length > 0, icon: ShieldAlert, href: "/crews", tone: coiExpired.length ? ("danger" as const) : ("warning" as const),
      text: coiExpired.length ? `${coiExpired.length} insurance certificate${coiExpired.length === 1 ? "" : "s"} expired` : `${coi.length} insurance certificate${coi.length === 1 ? "" : "s"} expiring`,
      meta: coi.map((s) => s.display_name).slice(0, 2).join(", ") },
  ].filter((a) => a.show);

  const allStages: PipelineStage[] = [
    { id: "leads", label: "Leads", stat: String(openLeadsRes.count ?? 0), hint: `${waiting.length} waiting on a reply`, href: "/leads", tone: waiting.length ? "warn" : "ok" },
    { id: "schedule", label: "Schedule", stat: `${todaysLive.length} today`, hint: `${done} done · ${todaysLive.length - done} to go`, href: "/schedule" },
    { id: "crews", label: "Crews", stat: `${unassigned.length} unassigned`, hint: coiExpired.length ? `${coiExpired.length} COI expired` : "upcoming visits", href: "/crews", tone: unassigned.length || coiExpired.length ? "warn" : "ok" },
    { id: "invoices", label: "Invoices", stat: dollars(outstanding), hint: `${openInvoices.length} open · ${overdue.length} overdue`, href: "/invoices", tone: overdue.length ? "danger" : "ok", rate: thisMonth?.revenueCents ? { value: Math.min(100, ((thisMonth.collectedCents ?? 0) / thisMonth.revenueCents) * 100), label: "collected of invoiced this month" } : undefined },
    { id: "payouts", label: "Payouts", stat: thisMonth?.payoutsCents != null ? dollars(thisMonth.payoutsCents) : "—", hint: "this month", href: "/payouts" },
    { id: "ghl", label: "GHL sync", stat: ghlStatus ? (ghlStatus.failedCount ? `${ghlStatus.failedCount} failed` : "Healthy") : "—", hint: ghlStatus ? `${ghlStatus.queue.pending} queued · ${ghlStatus.webhooks24h} webhooks 24h` : "owner/admin only", href: "/settings/integrations", tone: ghlStatus?.failedCount ? "danger" : "ai" },
    { id: "agents", label: "Agents", stat: `${followUps.length} follow-ups`, hint: "AI workforce", href: "/agents", tone: "ai" },
    { id: "board", label: "Roast Room", stat: "Advisors", hint: "pressure-test a decision", href: "/board", tone: "ai" },
  ];
  const pipeline = allStages.filter((s) => (s.id !== "board" || isAdmin) && (s.id !== "agents" || prototypeRoutesEnabled()));

  return (
    <ReplayProvider frames={replay} includesDemo={growth.includesDemo}>
    <div className="mx-auto w-full max-w-[1400px] space-y-8 px-4 py-8 md:px-8">
      <PageHeader
        eyebrow={`Operations · ${formatNyDate(now, "weekday")}`}
        title="Command Center"
        description={`${todaysLive.length} visit${todaysLive.length === 1 ? "" : "s"} today · ${waiting.length} lead${waiting.length === 1 ? "" : "s"} waiting · ${overdue.length} overdue invoice${overdue.length === 1 ? "" : "s"}`}
      />

      <ReplayDeck />

      <KpiBand>
        <ReplayStatTile
          metric="visits"
          label="Jobs today"
          figure={{ value: todaysLive.length, kind: "count" }}
          hint={`${done} done · ${todaysLive.length - done} to go`}
          spark={jobsPerDay}
          delta={{ label: `${signedCount(jobsDelta)} vs last ${formatNyDate(now, "weekday").split(",")[0]}`, direction: direction(jobsDelta), good: jobsDelta >= 0 }}
          href="/schedule"
          index={1}
        />
        <ReplayStatTile
          metric="monthToDate"
          label="Revenue this month"
          figure={{ value: Math.round(revenue / 100) * 100, kind: "cents", hideZeroCents: true }}
          hint="completed jobs"
          spark={revenueSeries}
          delta={revenuePct ? { label: `${revenuePct} vs last month`, direction: direction(revenue - lastMonthRevenue), good: revenue >= lastMonthRevenue } : undefined}
          href="/invoices"
          index={2}
          hero
        />
        <StatTile
          label="Open leads"
          figure={{ value: openLeadsRes.count ?? 0, kind: "count" }}
          hint={replyMedian === null ? undefined : `median reply ${shortDuration(replyMedian)}`}
          spark={newPerDay}
          delta={{ label: `${signedCount(thisWeek - lastWeek)} new vs last week`, direction: direction(thisWeek - lastWeek), good: thisWeek >= lastWeek }}
          href="/leads"
          index={3}
        />
        <StatTile
          label="Outstanding"
          figure={{ value: Math.round(outstanding / 100) * 100, kind: "cents", hideZeroCents: true }}
          hint={`${openInvoices.length} open invoice${openInvoices.length === 1 ? "" : "s"}`}
          delta={overdue.length ? { label: `${dollars(overdueCents)} overdue`, direction: "up", good: false } : undefined}
          href="/invoices"
          index={4}
        />
      </KpiBand>

      <PipelineMap stages={pipeline} />

      <GrowthCard snapshot={growth} commercial={commercialGoal} index={4} />

      <RevenueByChannelPanel data={byChannel} index={5} />

      {cashForecast && <CashForecastBanner forecast={cashForecast} />}

      <ComplianceAlertsCard alerts={complianceDue} />

      {aiSummary && <AiBudgetBanner summary={aiSummary} />}

      {ghlStatus && <FailedSyncsCard status={ghlStatus} />}

      <section aria-labelledby="finance" className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="finance" className="font-heading text-lg font-medium text-ink">Finance, {thisMonth ? monthShort(thisMonth.monthStart) : "this month"}</h2>
            <p className="text-[13px] text-ink-muted">Invoiced, collected and paid out, by New York month. Margin is collected minus payouts.</p>
          </div>
          <Link href="/invoices" className="text-[13px] text-brand-text underline-offset-4 hover:underline">All invoices</Link>
        </div>
        <div className={isAdmin ? "grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5" : "grid grid-cols-1 gap-3 sm:grid-cols-3"} data-testid="finance-tiles">
          <StatTile label="Invoiced" figure={{ value: thisMonth?.revenueCents ?? 0, kind: "cents", hideZeroCents: true }} hint="sent this month" index={5} />
          <StatTile label="Collected" figure={{ value: thisMonth?.collectedCents ?? 0, kind: "cents", hideZeroCents: true }} hint="payments minus refunds" index={6} />
          <StatTile label="Unpaid" figure={{ value: thisMonth?.outstandingCents ?? 0, kind: "cents", hideZeroCents: true }} hint="from this month's invoices" index={7} />
          {isAdmin && <StatTile label="Payouts" figure={{ value: thisMonth?.payoutsCents ?? 0, kind: "cents", hideZeroCents: true }} hint="marked paid this month" index={8} />}
          {isAdmin && (
            <StatTile
              label="Gross margin"
              figure={{ value: thisMonth?.marginCents ?? 0, kind: "cents", hideZeroCents: true }}
              hint={(() => {
                const bps = marginBps(thisMonth?.marginCents ?? 0, thisMonth?.collectedCents ?? 0);
                return bps === null ? "nothing collected yet" : `${(bps / 100).toFixed(1)}% of collected`;
              })()}
              index={9}
            />
          )}
        </div>
        <GlassPanel as="div" className="kc-enter p-5" style={{ "--i": 10 } as React.CSSProperties}>
          <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
            <h3 className="font-heading text-base font-medium text-ink">Collected, last 6 months</h3>
            <AnimatedNumber value={months.reduce((a, m) => a + m.collectedCents, 0)} kind="cents" hideZeroCents className="font-heading text-xl font-medium text-ink tabular" />
          </div>
          <BarChart
            values={months.map((m) => m.collectedCents)}
            labels={months.map((m) => monthShort(m.monthStart))}
            format="dollars-short"
            ariaLabel={`Money collected per month over the last six months, ${dollars(months.reduce((a, m) => a + m.collectedCents, 0))} in total`}
            height={160}
          />
        </GlassPanel>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="min-w-0 space-y-6 lg:col-span-2">
          <section aria-labelledby="revenue-30" className="kc-enter rounded-md border glass-card p-5" style={stagger(5)}>
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 id="revenue-30" className="font-heading text-lg font-medium text-ink">Revenue, last 30 days</h2>
                <p className="text-[13px] text-ink-muted">Completed jobs, by New York day</p>
              </div>
              <AnimatedNumber value={Math.round(revenue30Total / 100) * 100} kind="cents" hideZeroCents className="font-heading text-2xl font-medium text-ink tabular" />
            </div>
            <AreaChart
              values={revenue30}
              labels={chartDays.map((d) => formatCalendarDate(d).replace(/, \d{4}$/, ""))}
              format="dollars-short"
              ariaLabel={`Revenue from completed jobs over the last 30 days, ${dollars(revenue30Total)} in total`}
              height={200}
            />
          </section>
          <div className="kc-enter" style={stagger(6)}>
          <DataTable title="Today's schedule" description={`${todays.length} visit${todays.length === 1 ? "" : "s"}`} storageKey="kc:density:command-center">
            {todays.length === 0 ? (
              <EmptyState icon={CheckCircle2} title="Nothing on the schedule today">
                Visits booked for today show up here with their crew and status.
              </EmptyState>
            ) : (
              <Table containerClassName="max-h-[520px]" stackOnMobile>
                <TableHeader>
                  <TableRow>
                    <TableHead>Time</TableHead>
                    <TableHead>Client</TableHead>
                    <TableHead>Crew</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Price</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {todays.map((j) => {
                    const client = j.account?.name ?? [j.contact?.first_name, j.contact?.last_name].filter(Boolean).join(" ");
                    const crew = j.job_assignments.length
                      ? j.job_assignments.map((a) => a.subcontractor?.display_name).filter(Boolean).join(", ")
                      : j.crew?.name ?? "Unassigned";
                    return (
                      <TableRow key={j.id}>
                        <TableCell label="Time" className="tabular">
                          {formatNyTime(j.scheduled_start)}–{formatNyTime(j.scheduled_end)}
                        </TableCell>
                        <TableCell label="Client" className="max-w-[180px] max-md:max-w-none">
                          {/* One wrapper so the stacked phone layout keeps name and borough together. */}
                          <div className="min-w-0 max-md:text-right">
                            <div className="truncate font-medium text-ink">{client}</div>
                            <div className="truncate text-[12px] text-ink-muted capitalize">{j.property?.borough?.replace("_", " ")}</div>
                          </div>
                        </TableCell>
                        <TableCell label="Crew" className="max-w-[150px] whitespace-normal max-md:max-w-none">
                          {crew === "Unassigned" ? <span className="text-warning">Unassigned</span> : crew}
                        </TableCell>
                        <TableCell label="Status">
                          <StatusPill tone={jobTone(j.status)}>{jobLabel[j.status]}</StatusPill>
                        </TableCell>
                        <TableCell label="Price" className="text-right font-medium tabular">
                          {formatCents(j.price_cents)}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </DataTable>
          </div>
        </div>

        <div className="space-y-6">
          <section aria-labelledby="attention" className="kc-enter relative overflow-hidden rounded-lg border border-hairline bg-highlight p-5 shadow-e2" style={stagger(7)}>
            <span aria-hidden className="pointer-events-none absolute -top-16 -right-16 size-48 rounded-full bg-brand/15 blur-3xl" />
            <h2 id="attention" className="relative font-heading text-lg font-medium text-ink">Needs attention</h2>
            {attention.length === 0 ? (
              <p className="mt-2 flex items-center gap-2 text-sm text-ink-muted">
                <CheckCircle2 className="size-4 text-success" aria-hidden /> All clear.
              </p>
            ) : (
              <ul className="relative mt-4 space-y-2">
                {attention.map((a) => {
                  const Icon = a.icon;
                  return (
                    <li key={a.key}>
                      <Link
                        href={a.href}
                        className="group flex items-center gap-3 rounded-sm border border-hairline bg-surface/80 px-3 py-2.5 transition-[border-color,background-color] duration-fast hover:border-brand/35 hover:bg-surface"
                      >
                        <span className={a.tone === "danger" ? "text-danger" : "text-warning"}>
                          <Icon className="size-5" aria-hidden />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-medium text-ink">{a.text}</span>
                          {a.meta && <span className="block truncate text-[12px] text-ink-muted">{a.meta}</span>}
                        </span>
                        <ArrowRight className="size-4 shrink-0 text-ink-muted transition-transform duration-fast group-hover:translate-x-0.5" aria-hidden />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <GlassPanel as="section" aria-labelledby="overdue-list" className="kc-enter p-5" style={stagger(8)} data-testid="overdue-list">
            <div className="flex items-baseline justify-between gap-2">
              <h2 id="overdue-list" className="font-heading text-lg font-medium text-ink">Overdue invoices</h2>
              {overdue.length > 0 && <span className="text-[13px] font-medium text-danger tabular">{dollars(overdueCents)}</span>}
            </div>
            {overdueList.length === 0 ? (
              <p className="mt-2 flex items-center gap-2 text-sm text-ink-muted"><CheckCircle2 className="size-4 text-success" aria-hidden /> Nothing overdue.</p>
            ) : (
              <ul className="mt-3 divide-y divide-hairline">
                {overdueList.map((o) => (
                  <li key={o.id}>
                    <Link href={`/invoices/${o.id}`} className="flex items-center justify-between gap-3 py-2.5 text-sm hover:text-brand-text">
                      <span className="min-w-0">
                        <span className="block truncate font-medium text-ink">{o.customer}</span>
                        <span className="text-[12px] text-ink-muted tabular">{invoiceNumberLabel(o.number)} · {o.daysLate} day{o.daysLate === 1 ? "" : "s"} late</span>
                      </span>
                      <span className="shrink-0 font-medium text-danger tabular">{formatCents(o.balance)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {overdue.length > overdueList.length && <Link href="/invoices" className="mt-2 inline-block text-[13px] text-brand-text underline-offset-4 hover:underline">+{overdue.length - overdueList.length} more</Link>}
          </GlassPanel>

          <section aria-labelledby="goals" className="kc-enter rounded-md border glass-card p-5" style={stagger(9)}>
            <h2 id="goals" className="font-heading text-lg font-medium text-ink">Goals this month</h2>
            {(goalsRes.data ?? []).length === 0 ? (
              <p className="mt-2 text-sm text-ink-muted">No goals set for this month.</p>
            ) : (
              <ul className="mt-3 space-y-4">
                {(goalsRes.data ?? []).map((g) => {
                  const actual = actuals[g.metric];
                  const pct = actual === null || actual === undefined || g.target_value === 0 ? 0 : Math.min(100, Math.round((actual / g.target_value) * 100));
                  const fmt = (n: number) => (g.metric === "revenue_cents" ? dollars(n) : String(n));
                  return (
                    <li key={g.id}>
                      <div className="flex items-baseline justify-between gap-3 text-sm">
                        <span className="font-medium text-ink">{GOAL_LABELS[g.metric]}</span>
                        <span className="text-ink-muted tabular">
                          {actual === null || actual === undefined ? "Not connected" : `${fmt(actual)} of ${fmt(g.target_value)}`}
                        </span>
                      </div>
                      <div
                        role="progressbar"
                        aria-label={GOAL_LABELS[g.metric]}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={pct}
                        className="mt-2 h-1.5 overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--kc-surface-raised)_55%,transparent)] ring-1 ring-hairline"
                      >
                        <div
                          className={pct >= 100 ? "h-full rounded-full bg-success-fill" : "h-full rounded-full bg-linear-to-r from-brand/60 to-brand shadow-[0_0_12px_var(--kc-glow)]"}
                          style={{ width: `${pct}%`, transformOrigin: "left", animation: "kc-grow-x var(--kc-duration-enter) var(--kc-ease-enter) both" }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>
      <DemoAnalytics pack="command" />
    </div>
    </ReplayProvider>
  );
}
