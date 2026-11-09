import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { COMPLIANCE_KINDS, CONTRACT_STATUSES, type ComplianceKind, type ContractStatus } from "@/lib/compliance";

type Db = SupabaseClient<Database>;
export type ComplianceDoc = {
  id: string;
  kind: ComplianceKind;
  title: string;
  accountId: string | null;
  accountName: string | null;
  projectId: string | null;
  projectTitle: string | null;
  issuedOn: string | null;
  expiresOn: string | null;
  contractStatus: ContractStatus | null;
  notes: string | null;
  createdAt: string;
};
export type ComplianceAccount = { id: string; name: string; coiRequired: boolean };
export type ComplianceProject = { id: string; title: string; accountName: string };

const kinds = COMPLIANCE_KINDS as readonly string[];
const statuses = CONTRACT_STATUSES as readonly string[];

/** Everything the compliance screen shows. Owner and admin only: RLS returns nothing to anyone else. */
export async function loadCompliance(db: Db) {
  const [docs, accounts, flags, projects, bidAccounts] = await Promise.all([
    db.from("compliance_documents").select("id, kind, title, account_id, project_id, issued_on, expires_on, contract_status, notes, created_at, account:accounts(name), project:projects(title)").order("created_at", { ascending: false }).limit(500),
    db.from("accounts").select("id, name").not("account_type", "is", null).order("name").limit(500),
    db.from("account_compliance").select("account_id, coi_required"),
    db.from("projects").select("id, title, account:accounts(name)").order("created_at", { ascending: false }).limit(200),
    // Any account a bid has been written for counts as a client too.
    db.from("bids").select("account:accounts(id, name)").limit(500),
  ]);
  for (const [what, r] of [["Documents", docs], ["Accounts", accounts], ["COI requirements", flags], ["Projects", projects], ["Bid accounts", bidAccounts]] as const) {
    if (r.error) throw new Error(`${what} query failed: ${r.error.message}`);
  }
  const required = new Set((flags.data ?? []).filter((f) => f.coi_required).map((f) => f.account_id));
  const rows = (docs.data ?? []) as unknown as {
    id: string; kind: string; title: string; account_id: string | null; project_id: string | null; issued_on: string | null; expires_on: string | null;
    contract_status: string | null; notes: string | null; created_at: string; account: { name: string } | null; project: { title: string } | null;
  }[];
  return {
    docs: rows
      .filter((d) => kinds.includes(d.kind))
      .map((d): ComplianceDoc => ({
        id: d.id, kind: d.kind as ComplianceKind, title: d.title, accountId: d.account_id, accountName: d.account?.name ?? null, projectId: d.project_id, projectTitle: d.project?.title ?? null,
        issuedOn: d.issued_on, expiresOn: d.expires_on, contractStatus: d.contract_status && statuses.includes(d.contract_status) ? (d.contract_status as ContractStatus) : null, notes: d.notes, createdAt: d.created_at,
      })),
    accounts: [...new Map([...(accounts.data ?? []), ...((bidAccounts.data ?? []) as unknown as { account: { id: string; name: string } | null }[]).flatMap((b) => (b.account ? [b.account] : []))].map((a) => [a.id, a])).values()]
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((a): ComplianceAccount => ({ id: a.id, name: a.name, coiRequired: required.has(a.id) })),
    projects: ((projects.data ?? []) as unknown as { id: string; title: string; account: { name: string } | null }[]).map((p): ComplianceProject => ({ id: p.id, title: p.title, accountName: p.account?.name ?? "" })),
  };
}

/** Documents with an expiry date, for the Command Center alert. */
export async function loadExpiringDocs(db: Db) {
  const { data, error } = await db.from("compliance_documents").select("id, kind, title, account_id, expires_on, account:accounts(name)").not("expires_on", "is", null).limit(500);
  if (error) throw new Error(`Compliance query failed: ${error.message}`);
  return ((data ?? []) as unknown as { id: string; kind: string; title: string; account_id: string | null; expires_on: string; account: { name: string } | null }[])
    .filter((d) => kinds.includes(d.kind))
    .map((d) => ({ id: d.id, kind: d.kind as ComplianceKind, title: d.title, expiresOn: d.expires_on, accountName: d.account?.name ?? null, accountId: d.account_id }));
}
