// The service area is whatever the owner enters (zip codes and cities); nothing here names a place. An empty
// list means "not set yet", which is different from "outside": booking asks for a zip but turns nobody away
// until an area exists.

export type ServiceArea = { zips: string[]; cities: string[] };
export type AreaStatus = "unset" | "inside" | "outside";

/** Splits pasted text (commas, spaces, new lines) into unique 5-digit zips and the entries that weren't one. */
export function parseZipList(text: string): { zips: string[]; invalid: string[] } {
  const parts = text.split(/[\s,;]+/).map((p) => p.trim()).filter(Boolean);
  const zips = [...new Set(parts.filter((p) => /^\d{5}$/.test(p)))].sort();
  return { zips, invalid: [...new Set(parts.filter((p) => !/^\d{5}$/.test(p)))] };
}

/** One city per line or comma, trimmed, one spelling each regardless of case. */
export function parseCityList(text: string): string[] {
  const seen = new Map<string, string>();
  for (const raw of text.split(/[\n,;]+/)) {
    const c = raw.trim().replace(/\s+/g, " ");
    if (c && !seen.has(c.toLowerCase())) seen.set(c.toLowerCase(), c);
  }
  return [...seen.values()].sort((a, b) => a.localeCompare(b));
}

export const hasServiceArea = (a: ServiceArea): boolean => a.zips.length > 0 || a.cities.length > 0;

/** Is this zip (or city) inside the area? "unset" while the owner hasn't entered one. */
export function areaStatus(area: ServiceArea, where: { zip?: string | null; city?: string | null }): AreaStatus {
  if (!hasServiceArea(area)) return "unset";
  const zip = where.zip?.trim().slice(0, 5);
  if (zip && area.zips.includes(zip)) return "inside";
  const city = where.city?.trim().toLowerCase();
  if (city && area.cities.some((c) => c.toLowerCase() === city)) return "inside";
  return "outside";
}
