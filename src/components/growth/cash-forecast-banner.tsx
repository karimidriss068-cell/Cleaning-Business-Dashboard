import Link from "next/link";
import { ArrowRight, Wallet } from "lucide-react";
import type { CashForecast } from "@/lib/pipeline-metrics";
import { formatCents } from "@/lib/format";
import { GlassPanel } from "@/components/system/glass-panel";
import { StatusPill } from "@/components/system/status-pill";

/** Command Center (owner/admin): shown only when the 30/60/90-day cash forecast dips under the buffer. Silent otherwise. */
export function CashForecastBanner({ forecast }: { forecast: CashForecast }) {
  if (!forecast.alert) return null;
  const low = forecast.bands.find((b) => b.belowBuffer);
  return (
    <GlassPanel as="section" aria-label="Cash forecast" level="flat" role="status" className="kc-enter p-4" data-testid="cash-forecast-banner">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-heading text-base font-medium text-ink"><Wallet className="size-4 text-brand-text" aria-hidden /> Cash forecast</h2>
        <StatusPill tone="danger">Under the buffer in {forecast.alert.label}</StatusPill>
      </div>
      <p className="mt-2 text-[13px] text-ink-muted tabular">
        Cash is forecast at {formatCents(forecast.alert.endCents, { hideZeroCents: true })} by the end of {low?.label}, under your {formatCents(forecast.bufferCents, { hideZeroCents: true })} buffer.
      </p>
      <Link href="/growth#projects" className="mt-3 inline-flex items-center gap-1.5 text-[13px] text-brand-text outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
        See the forecast <ArrowRight className="size-3.5" aria-hidden />
      </Link>
    </GlassPanel>
  );
}
