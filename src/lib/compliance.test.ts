import { describe, expect, it } from "vitest";
import { complianceAlerts, daysUntil, expiryState, hasValidClientCoi } from "@/lib/compliance";

const today = "2026-11-08";
describe("expiryState", () => {
  it("has no state without a date", () => expect(expiryState(null, today)).toBe("none"));
  it("splits at 30 and 60 days and at today", () => {
    expect(expiryState("2026-11-07", today)).toBe("expired");
    expect(expiryState("2026-11-08", today)).toBe("within_30");
    expect(expiryState("2026-12-08", today)).toBe("within_30");
    expect(expiryState("2026-12-09", today)).toBe("within_60");
    expect(expiryState("2027-01-07", today)).toBe("within_60");
    expect(expiryState("2027-01-08", today)).toBe("valid");
  });
  it("counts days across a month end", () => expect(daysUntil("2026-12-08", today)).toBe(30));
});

describe("complianceAlerts", () => {
  const doc = (id: string, expiresOn: string | null, accountId: string | null = null) => ({ id, kind: "client_coi" as const, title: id, expiresOn, accountName: null, accountId });
  it("lists expired and soon-to-expire documents, soonest first", () => {
    const a = complianceAlerts([doc("a", "2027-06-01"), doc("b", "2026-12-01", "x"), doc("c", "2026-11-01", "y"), doc("d", "2027-01-01", "z"), doc("e", null, "w")], today);
    expect(a.map((x) => [x.id, x.state])).toEqual([["c", "expired"], ["b", "within_30"], ["d", "within_60"]]);
  });
  it("does not nag about a certificate that has been renewed", () => {
    const a = complianceAlerts([doc("old", "2026-11-20", "x"), doc("new", "2027-10-01", "x")], today);
    expect(a).toEqual([]);
  });
  it("still shows an expired one when its renewal has also lapsed", () => {
    expect(complianceAlerts([doc("old", "2026-10-01", "x"), doc("newer", "2026-10-20", "x")], today).map((x) => x.id)).toEqual(["old", "newer"]);
  });
});

describe("hasValidClientCoi", () => {
  const docs = [{ kind: "client_coi" as const, accountId: "acc", projectId: null, expiresOn: "2027-01-01" }, { kind: "our_coi" as const, accountId: null, projectId: null, expiresOn: "2030-01-01" }];
  it("matches the account or the project, not our own COI", () => {
    expect(hasValidClientCoi(docs, "acc", "p1", today)).toBe(true);
    expect(hasValidClientCoi(docs, "other", "p1", today)).toBe(false);
    expect(hasValidClientCoi([{ ...docs[0], accountId: null, projectId: "p1" }], "other", "p1", today)).toBe(true);
  });
  it("ignores an expired one and accepts no expiry", () => {
    expect(hasValidClientCoi([{ ...docs[0], expiresOn: "2026-11-07" }], "acc", "p1", today)).toBe(false);
    expect(hasValidClientCoi([{ ...docs[0], expiresOn: null }], "acc", "p1", today)).toBe(true);
  });
});
