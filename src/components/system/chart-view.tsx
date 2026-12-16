"use client";

import { useState } from "react";
import { formatCents } from "@/lib/format";
import type { ChartFormat } from "@/lib/chart-format";

/**
 * Every chart can be read as a table: the same numbers, exact to the cent, for anyone who can't or would rather not read a
 * picture (and for copying). The toggle is a text button under the chart, and the chart is what shows first.
 */
export function ChartView({
  values,
  labels,
  format,
  ariaLabel,
  children,
}: {
  values: number[];
  labels: string[];
  format: ChartFormat;
  ariaLabel: string;
  children: React.ReactNode;
}) {
  const [asTable, setAsTable] = useState(false);
  const exact = (v: number) => (format === "count" ? Math.round(v).toLocaleString("en-US") : formatCents(Math.round(v)));
  return (
    <div>
      {asTable ? (
        <div className="max-h-64 overflow-auto rounded-sm border border-hairline">
          <table className="w-full text-[13px]" aria-label={`${ariaLabel} as a table`}>
            <thead className="sticky top-0 bg-surface-raised text-left text-[11px] tracking-[0.08em] text-ink-muted uppercase">
              <tr><th className="px-3 py-2 font-semibold">Date</th><th className="px-3 py-2 text-right font-semibold">Value</th></tr>
            </thead>
            <tbody>
              {values.map((v, i) => (
                <tr key={i} className="border-t border-hairline">
                  <td className="px-3 py-1.5 text-ink-muted">{labels[i]}</td>
                  <td className="px-3 py-1.5 text-right text-ink tabular">{exact(v)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        children
      )}
      <div className="mt-2 flex justify-end">
        <button type="button" aria-pressed={asTable} onClick={() => setAsTable((t) => !t)} className="text-[12px] text-brand-text underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring">
          {asTable ? "View as chart" : "View as table"}
        </button>
      </div>
    </div>
  );
}
