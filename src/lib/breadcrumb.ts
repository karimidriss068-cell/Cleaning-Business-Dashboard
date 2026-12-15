// The trail shown in the header: Home, the section the page belongs to (from the navigation), and the page itself.
// Pure, so it is tested; labels for the settings sub-pages are written out, anything else is title-cased.

import { crewNav, officeNav } from "@/config/navigation";

export type Crumb = { label: string; href?: string };

const sub: Record<string, string> = {
  pricing: "Pricing rules",
  "home-pricing": "Home cleaning prices",
  compliance: "Compliance documents",
  integrations: "Integrations",
  "ai-usage": "AI usage",
  new: "New",
  print: "Print",
  settings: "Settings",
  pay: "Pay",
  tokens: "Tokens",
};
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const title = (s: string) => s.replace(/[-_]/g, " ").replace(/^\w/, (c) => c.toUpperCase());

export function breadcrumbFor(pathname: string): Crumb[] {
  const parts = pathname.split("/").filter(Boolean);
  if (parts.length === 0) return [];
  const isHome = parts[0] === "command-center" || parts[0] === "my-jobs";
  if (isHome && parts.length === 1) return [];
  const rest = parts.slice(1);
  const label = (p: string) => (UUID.test(p) ? "Details" : (sub[p] ?? title(p)));
  // A cleaner's home is their jobs, so their trail starts there and has no section of its own.
  if (isHome) return [{ label: "Home", href: `/${parts[0]}` }, ...rest.map((p, i): Crumb => (i === rest.length - 1 ? { label: label(p) } : { label: label(p), href: `/${parts.slice(0, i + 2).join("/")}` }))];
  const section = [...officeNav, ...crewNav].find((i) => i.href === `/${parts[0]}`);
  const crumbs: Crumb[] = [{ label: "Home", href: "/command-center" }];
  const sectionLabel = section?.label ?? (sub[parts[0]] ?? title(parts[0]));
  const shown = rest.filter((p, i) => !(p === "print" && i === rest.length - 1 && rest.length > 1));
  // Only link a section that has a page of its own (there is no /bids or /settings/pricing index to go back to).
  crumbs.push(shown.length === 0 || !section ? { label: sectionLabel } : { label: sectionLabel, href: `/${parts[0]}` });
  shown.forEach((p, i) => crumbs.push(i === shown.length - 1 ? { label: label(p) } : { label: label(p), href: `/${parts.slice(0, i + 2).join("/")}` }));
  return crumbs;
}
