import Link from "next/link";
import { ArrowRight, ShieldAlert } from "lucide-react";
import type { ComplianceAlert } from "@/lib/compliance";
import { kindLabel } from "@/lib/compliance";
import { formatCalendarDate } from "@/lib/format";
import { GlassPanel } from "@/components/system/glass-panel";
import { StatusPill } from "@/components/system/status-pill";

/** Command Center (owner/admin): insurance and paperwork that has expired or expires within 60 days. Silent when there is none. */
export function ComplianceAlertsCard({ alerts }: { alerts: ComplianceAlert[] }) {
  if (alerts.length === 0) return null;
  const worst = alerts[0];
  return (
    <GlassPanel as="section" aria-label="Expiring documents" level="flat" role="status" className="kc-enter p-4" data-testid="compliance-alerts-card">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-heading text-base font-medium text-ink"><ShieldAlert className="size-4 text-brand-text" aria-hidden /> Documents expiring</h2>
        <StatusPill tone={worst.state === "within_60" ? "warning" : "danger"}>{worst.state === "expired" ? "Expired" : worst.state === "within_30" ? "30 days or less" : "Within 60 days"}</StatusPill>
      </div>
      <ul className="mt-2 space-y-1 text-[13px] text-ink-muted">
        {alerts.slice(0, 4).map((a) => (
          <li key={a.id}>
            <span className="text-ink">{a.title}</span> ({kindLabel[a.kind]}{a.accountName ? `, ${a.accountName}` : ""}) · {a.state === "expired" ? "expired" : `${a.days} day${a.days === 1 ? "" : "s"} left`}{a.expiresOn ? `, ${formatCalendarDate(a.expiresOn)}` : ""}
          </li>
        ))}
        {alerts.length > 4 && <li>and {alerts.length - 4} more</li>}
      </ul>
      <Link href="/settings/compliance" className="mt-3 inline-flex items-center gap-1.5 text-[13px] text-brand-text outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
        Compliance documents <ArrowRight className="size-3.5" aria-hidden />
      </Link>
    </GlassPanel>
  );
}
