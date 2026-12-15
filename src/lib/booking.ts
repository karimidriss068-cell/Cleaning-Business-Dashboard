// Booking rules shared by the public page, the server and the tests: the arrival windows a customer can pick,
// which days are open, and the cancellation policy wording (built from the owner's prices, so the number on the
// page is the number on the booking). Dates are New York calendar days.

import { addDays, formatCents, nyDateString, nyToday, nyWallTimeToUtc } from "@/lib/format";

/** Bump when the policy sentence changes; the booking stores the exact wording it was shown. */
export const BOOKING_TERMS_VERSION = "2026-12-a";

/** Arrival windows, by the hour the window starts (New York time). The database accepts only these starts. */
export const ARRIVAL_WINDOWS = [
  { hour: 9, label: "Morning, 9am to 12pm" },
  { hour: 12, label: "Midday, 12pm to 3pm" },
  { hour: 15, label: "Afternoon, 3pm to 6pm" },
] as const;
export type ArrivalHour = (typeof ARRIVAL_WINDOWS)[number]["hour"];

/** Shortest notice and furthest ahead a customer can book (the database enforces the same). */
export const MIN_NOTICE_HOURS = 12;
export const MAX_DAYS_AHEAD = 90;

const hhmm = (hour: number) => `${String(hour).padStart(2, "0")}:00`;

/** The moment a window starts on a New York day, as UTC. */
export const windowStart = (date: string, hour: ArrivalHour): Date => nyWallTimeToUtc(date, hhmm(hour));

/** The windows still open on a day, given the notice rule. */
export function openWindows(date: string, now: Date): (typeof ARRIVAL_WINDOWS)[number][] {
  const earliest = now.getTime() + MIN_NOTICE_HOURS * 3600000;
  const latest = now.getTime() + MAX_DAYS_AHEAD * 86400000;
  return ARRIVAL_WINDOWS.filter((w) => {
    const t = windowStart(date, w.hour).getTime();
    return t >= earliest && t <= latest;
  });
}

/** The next `count` days that have at least one open window. */
export function openDays(now: Date, count = 14): string[] {
  const out: string[] = [];
  for (let d = nyToday(now), i = 0; out.length < count && i < MAX_DAYS_AHEAD + 1; d = addDays(d, 1), i++) {
    if (openWindows(d, now).length > 0) out.push(d);
  }
  return out;
}

/** The sentence the customer agrees to. Built from the saved prices so the page and the booking agree. */
export function cancellationWording(feeCents: number, hours: number): string {
  const fee = formatCents(feeCents);
  if (feeCents === 0 || hours === 0) return "I understand a card is kept on file for my cleaning, and that I can cancel or move a visit at any time.";
  return `I understand a card is kept on file for my cleaning, and that if I cancel or move a visit less than ${hours} hours before it starts, a late-cancellation fee of ${fee} applies.`;
}

/** Does this UTC moment fall on an allowed window start? (For checks in tests and the server.) */
export function isWindowStart(at: Date): boolean {
  const day = nyDateString(at);
  return ARRIVAL_WINDOWS.some((w) => windowStart(day, w.hour).getTime() === at.getTime());
}
