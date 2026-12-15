import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { brand, directionIds, directions, type DirectionId, type ThemeName } from "@/config/brand";
import { financeContext } from "@/lib/finance-auth";
import { HEADROOM, contrast, pairs } from "@/lib/theme/contrast";
import { PageHeader } from "@/components/shell/page-header";
import { GlassPanel } from "@/components/system/glass-panel";

export const metadata: Metadata = { title: `Design tokens · ${brand.name}`, robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const THEMES: ThemeName[] = ["light", "dark"];

/** Owner/admin only: every colour token of one direction in both themes, with the contrast ratios the build checks. */
export default async function TokensPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const ctx = await financeContext();
  if (!ctx) redirect("/login");
  if (!ctx.isAdmin) notFound();
  const sp = z.object({ d: z.enum(directionIds as [DirectionId, ...DirectionId[]]).catch("crimson") }).parse(Object.fromEntries(Object.entries(await searchParams).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])));
  const direction = directions[sp.d];

  return (
    <div className="mx-auto w-full max-w-[1400px] space-y-6 px-4 py-6 md:px-6">
      <PageHeader eyebrow="Design" title="Design tokens" description={`${direction.label}: every colour in both themes, and the contrast the build requires (WCAG 2.2, with ${HEADROOM} to spare).`} />
      <nav aria-label="Direction" className="flex flex-wrap gap-2">
        {directionIds.map((id) => (
          <Link key={id} href={`/design/tokens?d=${id}`} aria-current={id === sp.d ? "page" : undefined} className={`rounded-full border px-3 py-1 text-[13px] ${id === sp.d ? "border-brand text-ink" : "border-hairline text-ink-muted hover:text-ink"}`}>
            {directions[id].label}
          </Link>
        ))}
      </nav>
      <div className="grid gap-6 xl:grid-cols-2">
        {THEMES.map((theme) => {
          const p = direction.palettes[theme];
          const extras = direction.extras?.[theme];
          const rows = pairs.map(([label, fg, bg, min]) => ({ label, fg: p[fg], bg: p[bg], min, ratio: contrast(p[fg], p[bg]) }));
          const failing = rows.filter((r) => r.ratio < r.min + HEADROOM).length;
          return (
            <GlassPanel key={theme} as="section" aria-labelledby={`tok-${theme}`} className="space-y-4 p-5" data-testid={`tokens-${theme}`}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 id={`tok-${theme}`} className="font-heading text-lg font-medium text-ink">{direction.themeNames?.[theme] ?? (theme === "light" ? "Light" : "Dark")}</h2>
                <span className="text-[13px] text-ink-muted tabular" data-testid={`tokens-${theme}-failing`}>{failing === 0 ? `All ${rows.length} pairs pass` : `${failing} of ${rows.length} pairs below the bar`}</span>
              </div>
              <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {[...Object.entries(p), ...Object.entries(extras ?? {})].map(([name, value]) => (
                  <li key={name} className="overflow-hidden rounded-sm border border-hairline">
                    <div className="h-9" style={{ background: value }} />
                    <div className="px-2 py-1.5">
                      <div className="truncate text-[12px] font-medium text-ink">{name}</div>
                      <div className="font-mono text-[11px] text-ink-muted">{value}</div>
                    </div>
                  </li>
                ))}
              </ul>
              <table className="w-full text-[12px]">
                <caption className="sr-only">Contrast pairs for {direction.label}, {theme}</caption>
                <thead>
                  <tr className="text-left text-ink-muted"><th scope="col" className="py-1 pr-2 font-medium">Pair</th><th scope="col" className="py-1 pr-2 text-right font-medium">Ratio</th><th scope="col" className="py-1 text-right font-medium">Needs</th></tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {rows.map((r) => (
                    <tr key={r.label}>
                      <td className="py-1 pr-2"><span aria-hidden className="mr-2 inline-block size-3 rounded-full align-middle ring-1 ring-hairline" style={{ background: `linear-gradient(90deg, ${r.fg} 50%, ${r.bg} 50%)` }} />{r.label}</td>
                      <td className={`py-1 pr-2 text-right tabular ${r.ratio >= r.min + HEADROOM ? "text-ink" : "text-danger"}`}>{r.ratio.toFixed(2)}{r.ratio >= r.min + HEADROOM ? " pass" : " fail"}</td>
                      <td className="py-1 text-right text-ink-muted tabular">{r.min}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </GlassPanel>
          );
        })}
      </div>
    </div>
  );
}
