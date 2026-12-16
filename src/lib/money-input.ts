import { parseDollarsToCents } from "@/lib/format";

/**
 * What a money field shows once the member leaves it: a valid amount is tidied to two decimals ("85.5" -> "85.50",
 * "$1,200" -> "1200.00"); anything else is left exactly as typed so the inline error can point at it.
 * The value is only ever turned into integer cents by parseDollarsToCents.
 */
export function tidyDollarsText(text: string): string {
  const cents = parseDollarsToCents(text);
  if (cents === null) return text;
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents);
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, "0")}`;
}
