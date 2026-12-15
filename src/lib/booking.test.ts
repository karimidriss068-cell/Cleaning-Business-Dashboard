import { describe, expect, it } from "vitest";
import { ARRIVAL_WINDOWS, cancellationWording, isWindowStart, openDays, openWindows, windowStart } from "@/lib/booking";

describe("arrival windows", () => {
  it("starts at 9am, 12pm and 3pm New York time", () => {
    expect(windowStart("2026-12-20", 9).toISOString()).toBe("2026-12-20T14:00:00.000Z");
    expect(windowStart("2026-12-20", 15).toISOString()).toBe("2026-12-20T20:00:00.000Z");
    // daylight time: the same wall time is an hour earlier in UTC
    expect(windowStart("2026-07-20", 9).toISOString()).toBe("2026-07-20T13:00:00.000Z");
  });
  it("closes a window with less than 12 hours' notice", () => {
    // Dec 20, 5pm New York: tomorrow 9am is 16 hours ahead; today's windows are gone
    const now = new Date("2026-12-20T22:00:00Z");
    expect(openWindows("2026-12-20", now)).toEqual([]);
    expect(openWindows("2026-12-21", now).map((w) => w.hour)).toEqual([9, 12, 15]);
    // Dec 20, 10pm: tomorrow 9am is only 11 hours ahead
    const late = new Date("2026-12-21T03:00:00Z");
    expect(openWindows("2026-12-21", late).map((w) => w.hour)).toEqual([12, 15]);
  });
  it("offers days in order starting with the first open one, and stops 90 days out", () => {
    const now = new Date("2026-12-20T22:00:00Z");
    const days = openDays(now, 3);
    expect(days).toEqual(["2026-12-21", "2026-12-22", "2026-12-23"]);
    expect(openWindows("2027-04-05", now)).toEqual([]);
  });
  it("recognizes only a window start", () => {
    expect(isWindowStart(windowStart("2026-12-20", 12))).toBe(true);
    expect(isWindowStart(new Date("2026-12-20T17:30:00Z"))).toBe(false);
    expect(ARRIVAL_WINDOWS).toHaveLength(3);
  });
});

describe("cancellationWording", () => {
  it("names the fee and the hours from the prices", () => {
    const w = cancellationWording(4000, 24);
    expect(w).toContain("24 hours");
    expect(w).toContain("$40");
    expect(w).toContain("card is kept on file");
  });
  it("changes with the prices", () => expect(cancellationWording(5500, 48)).toContain("$55"));
  it("says so plainly when there is no fee", () => expect(cancellationWording(0, 24)).toContain("at any time"));
});
