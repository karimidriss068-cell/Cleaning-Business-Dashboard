// Compliance document rules shared by the screen, the Command Center alert and the tests: the kinds of
// document, how close to expiring one is, and whether a client has a COI that still counts. Pure; dates are
// New York days (YYYY-MM-DD).

import { addDays } from "@/lib/format";

export const COMPLIANCE_KINDS = ["our_coi", "client_coi", "our_w9", "contract", "bid_pdf"] as const;
export type ComplianceKind = (typeof COMPLIANCE_KINDS)[number];
export const kindLabel: Record<ComplianceKind, string> = {
  our_coi: "Our certificate of insurance",
  client_coi: "Client certificate of insurance",
  our_w9: "Our W-9",
  contract: "Contract",
  bid_pdf: "Bid PDF",
};
export const CONTRACT_STATUSES = ["draft", "sent", "signed"] as const;
export type ContractStatus = (typeof CONTRACT_STATUSES)[number];
export const contractStatusLabel: Record<ContractStatus, string> = { draft: "Draft", sent: "Sent", signed: "Signed" };

/** Days before expiry that raise an alert on the Command Center. */
export const ALERT_DAYS = [60, 30] as const;

export type ExpiryState = "none" | "valid" | "within_60" | "within_30" | "expired";
export const expiryLabel: Record<ExpiryState, string> = { none: "No expiry", valid: "Valid", within_60: "Expires within 60 days", within_30: "Expires within 30 days", expired: "Expired" };

export function expiryState(expiresOn: string | null, today: string): ExpiryState {
  if (!expiresOn) return "none";
  if (expiresOn < today) return "expired";
  if (expiresOn <= addDays(today, 30)) return "within_30";
  if (expiresOn <= addDays(today, 60)) return "within_60";
  return "valid";
}

/** Whole days from today to the date (negative once past). */
export const daysUntil = (date: string, today: string): number => Math.round((Date.parse(date) - Date.parse(today)) / 86400000);

export type AlertDoc = { id: string; kind: ComplianceKind; title: string; expiresOn: string | null; accountName: string | null };
export type ComplianceAlert = AlertDoc & { state: "within_60" | "within_30" | "expired"; days: number };

/** Documents that are expired or inside 60 days, soonest first. A document with a newer one of the same kind and client is not nagged. */
export function complianceAlerts(docs: (AlertDoc & { accountId?: string | null })[], today: string): ComplianceAlert[] {
  const latest = new Map<string, string>();
  for (const d of docs) {
    if (!d.expiresOn) continue;
    const key = `${d.kind}:${d.accountId ?? ""}`;
    if (!latest.has(key) || (latest.get(key) as string) < d.expiresOn) latest.set(key, d.expiresOn);
  }
  return docs
    .flatMap((d) => {
      if (!d.expiresOn) return [];
      const key = `${d.kind}:${d.accountId ?? ""}`;
      // A renewed certificate replaces the old one.
      if ((latest.get(key) as string) > d.expiresOn && expiryState(latest.get(key) as string, today) !== "expired") return [];
      const state = expiryState(d.expiresOn, today);
      if (state !== "within_60" && state !== "within_30" && state !== "expired") return [];
      return [{ id: d.id, kind: d.kind, title: d.title, expiresOn: d.expiresOn, accountName: d.accountName, state, days: daysUntil(d.expiresOn, today) }];
    })
    .sort((a, b) => a.days - b.days);
}

/** Does the client have a COI that hasn't expired? Matches the database function that guards starting a project. */
export function hasValidClientCoi(docs: { kind: ComplianceKind; accountId: string | null; projectId: string | null; expiresOn: string | null }[], accountId: string, projectId: string, today: string): boolean {
  return docs.some((d) => d.kind === "client_coi" && (d.accountId === accountId || d.projectId === projectId) && (d.expiresOn === null || d.expiresOn >= today));
}
