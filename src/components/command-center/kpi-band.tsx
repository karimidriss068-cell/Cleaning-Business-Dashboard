import { cn } from "@/lib/utils";

/**
 * The four numbers that matter, as one band. In Crimson & Cream it is the oxblood band with a 54-degree cut into
 * lacquer and one gold hero figure (`hero` on a StatTile); every other direction shows the same tiles as a plain grid,
 * so nothing is lost where the band isn't part of the look. The styling is in globals.css (`.kc-kpi-band`).
 */
export function KpiBand({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <section aria-label="Key numbers" data-slot="kpi-band" className={cn("kc-kpi-band grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4", className)}>
      {children}
    </section>
  );
}
