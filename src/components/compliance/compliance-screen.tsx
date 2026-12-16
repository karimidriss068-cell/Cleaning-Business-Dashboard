"use client";

import { ConfirmDialog } from "@/components/system/confirm-dialog";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Eye, FileUp, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { complianceViewUrl, removeComplianceDocument, setAccountCoiRequired, setContractStatus, uploadComplianceDocument } from "@/app/actions/compliance";
import { COMPLIANCE_KINDS, CONTRACT_STATUSES, complianceAlerts, contractStatusLabel, expiryLabel, expiryState, kindLabel, type ComplianceKind, type ContractStatus, type ExpiryState } from "@/lib/compliance";
import { formatCalendarDate } from "@/lib/format";
import type { ComplianceAccount, ComplianceDoc, ComplianceProject } from "@/lib/compliance-data";
import type { Tone } from "@/lib/status";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { GlassPanel } from "@/components/system/glass-panel";
import { StatusPill } from "@/components/system/status-pill";

const tone: Record<ExpiryState, Tone> = { none: "neutral", valid: "success", within_60: "warning", within_30: "danger", expired: "danger" };
const kindItems = COMPLIANCE_KINDS.map((k) => ({ value: k, label: kindLabel[k] }));
const statusItems = CONTRACT_STATUSES.map((s) => ({ value: s, label: contractStatusLabel[s] }));
const NONE = "none";

function Field({ id, label, hint, children }: { id: string; label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint ? <p className="text-[12px] text-ink-muted">{hint}</p> : null}
    </div>
  );
}

/** Owner/admin: insurance certificates, W-9, contracts and bid PDFs as files with dates, and which clients need a COI. */
export function ComplianceScreen({ docs, accounts, projects, today }: { docs: ComplianceDoc[]; accounts: ComplianceAccount[]; projects: ComplianceProject[]; today: string }) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, start] = useTransition();
  const [docToRemove, setDocToRemove] = useState<string | null>(null);
  const [kind, setKind] = useState<ComplianceKind>("client_coi");
  const [title, setTitle] = useState("");
  const [account, setAccount] = useState(NONE);
  const [project, setProject] = useState(NONE);
  const [issued, setIssued] = useState("");
  const [expires, setExpires] = useState("");
  const [status, setStatus] = useState<ContractStatus>("draft");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);

  const accountItems = [{ value: NONE, label: "No client" }, ...accounts.map((a) => ({ value: a.id, label: a.name }))];
  const projectItems = [{ value: NONE, label: "No project" }, ...projects.map((p) => ({ value: p.id, label: `${p.title} (${p.accountName})` }))];
  const alerts = complianceAlerts(docs.map((d) => ({ id: d.id, kind: d.kind, title: d.title, expiresOn: d.expiresOn, accountName: d.accountName, accountId: d.accountId })), today);

  function act(fn: () => Promise<{ ok: true } | { ok: false; message: string }>, success: string, after?: () => void) {
    start(async () => {
      const r = await fn();
      if (r.ok) {
        toast.success(success);
        router.refresh();
        after?.();
      } else {
        toast.error(r.message);
        setError(r.message);
      }
    });
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const file = fileRef.current?.files?.[0];
    if (!file) return setError("Choose a file to upload");
    if (kind === "client_coi" && account === NONE && project === NONE) return setError("Choose the client this certificate is for");
    const fd = new FormData();
    fd.set("kind", kind);
    fd.set("title", title);
    if (account !== NONE) fd.set("accountId", account);
    if (project !== NONE) fd.set("projectId", project);
    if (issued) fd.set("issuedOn", issued);
    if (expires) fd.set("expiresOn", expires);
    if (kind === "contract") fd.set("contractStatus", status);
    if (notes) fd.set("notes", notes);
    fd.set("file", file);
    act(() => uploadComplianceDocument(fd), "Document saved", () => {
      setTitle(""); setIssued(""); setExpires(""); setNotes(""); setAccount(NONE); setProject(NONE);
      if (fileRef.current) fileRef.current.value = "";
    });
  }
  function view(id: string) {
    start(async () => {
      const r = await complianceViewUrl({ id });
      if (r.ok) window.open(r.url, "_blank", "noopener,noreferrer");
      else toast.error(r.message);
    });
  }

  return (
    <div className="space-y-6">
      <GlassPanel as="section" aria-labelledby="cp-alerts" className="space-y-3 p-5" data-testid="compliance-alerts">
        <h2 id="cp-alerts" className="font-heading text-lg font-medium text-ink">Expiring soon</h2>
        {alerts.length === 0 ? (
          <p className="text-sm text-ink-muted">Nothing expires in the next 60 days.</p>
        ) : (
          <ul className="divide-y divide-hairline text-sm">
            {alerts.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span className="text-ink">{a.title}{a.accountName ? <span className="text-ink-muted"> · {a.accountName}</span> : null}</span>
                <span className="flex items-center gap-2 text-ink-muted tabular">
                  {a.expiresOn ? formatCalendarDate(a.expiresOn) : ""}
                  <StatusPill tone={tone[a.state]}>{a.state === "expired" ? "Expired" : `${a.days} day${a.days === 1 ? "" : "s"} left`}</StatusPill>
                </span>
              </li>
            ))}
          </ul>
        )}
      </GlassPanel>

      <GlassPanel as="section" aria-labelledby="cp-add" className="space-y-4 p-5 md:p-6">
        <h2 id="cp-add" className="font-heading text-lg font-medium text-ink">Add a document</h2>
        <form onSubmit={submit} className="space-y-4" noValidate aria-label="Add a compliance document">
          <div className="grid gap-4 md:grid-cols-3">
            <Field id="cp-kind" label="Kind">
              <Select items={kindItems} value={kind} onValueChange={(v) => v && setKind(v as ComplianceKind)}>
                <SelectTrigger id="cp-kind" className="h-11 w-full md:h-9" aria-label="Kind of document"><SelectValue /></SelectTrigger>
                <SelectContent>{kindItems.map((k) => <SelectItem key={k.value} value={k.value}>{k.label}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
            <Field id="cp-title" label="Title">
              <Input id="cp-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={160} className="h-11 md:h-9" />
            </Field>
            <Field id="cp-account" label="Client" hint={kind === "client_coi" ? "Required for a client certificate." : undefined}>
              <Select items={accountItems} value={account} onValueChange={(v) => v && setAccount(v)}>
                <SelectTrigger id="cp-account" className="h-11 w-full md:h-9" aria-label="Client"><SelectValue /></SelectTrigger>
                <SelectContent>{accountItems.map((a) => <SelectItem key={a.value} value={a.value}>{a.label}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
            <Field id="cp-project" label="Project">
              <Select items={projectItems} value={project} onValueChange={(v) => v && setProject(v)}>
                <SelectTrigger id="cp-project" className="h-11 w-full md:h-9" aria-label="Project"><SelectValue /></SelectTrigger>
                <SelectContent>{projectItems.map((p) => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
            <Field id="cp-issued" label="Issued on">
              <Input id="cp-issued" type="date" value={issued} onChange={(e) => setIssued(e.target.value)} className="h-11 md:h-9" />
            </Field>
            <Field id="cp-expires" label="Expires on">
              <Input id="cp-expires" type="date" value={expires} onChange={(e) => setExpires(e.target.value)} className="h-11 md:h-9" />
            </Field>
            {kind === "contract" && (
              <Field id="cp-status" label="Contract status">
                <Select items={statusItems} value={status} onValueChange={(v) => v && setStatus(v as ContractStatus)}>
                  <SelectTrigger id="cp-status" className="h-11 w-full md:h-9" aria-label="Contract status"><SelectValue /></SelectTrigger>
                  <SelectContent>{statusItems.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
            )}
            <Field id="cp-notes" label="Notes" hint="Short note only. Don't type policy numbers, tax IDs or bank details; the file is the record.">
              <Input id="cp-notes" value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={300} className="h-11 md:h-9" />
            </Field>
            <Field id="cp-file" label="File (PDF, JPG or PNG, up to 10 MB)">
              <Input id="cp-file" ref={fileRef} type="file" accept="application/pdf,image/jpeg,image/png" className="h-11 md:h-9" />
            </Field>
          </div>
          {error ? <p role="alert" className="text-[13px] text-danger" data-testid="compliance-error">{error}</p> : null}
          <Button type="submit" disabled={pending} className="h-11 sm:h-9" data-testid="compliance-upload"><FileUp className="size-4" aria-hidden /> {pending ? "Saving…" : "Upload document"}</Button>
        </form>
      </GlassPanel>

      <GlassPanel as="section" aria-labelledby="cp-list" className="space-y-3 p-5" data-testid="compliance-list">
        <h2 id="cp-list" className="font-heading text-lg font-medium text-ink">Documents</h2>
        {docs.length === 0 ? (
          <p className="text-sm text-ink-muted">No documents yet. Add your certificate of insurance first.</p>
        ) : (
          <ul className="divide-y divide-hairline">
            {docs.map((d) => {
              const state = expiryState(d.expiresOn, today);
              return (
                <li key={d.id} className="flex flex-wrap items-center justify-between gap-3 py-3" data-testid="compliance-row">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink">{d.title}</p>
                    <p className="text-[12px] text-ink-muted">{kindLabel[d.kind]}{d.accountName ? ` · ${d.accountName}` : ""}{d.projectTitle ? ` · ${d.projectTitle}` : ""}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {d.kind === "contract" && d.contractStatus ? (
                      <Select items={statusItems} value={d.contractStatus} onValueChange={(v) => v && act(() => setContractStatus({ id: d.id, status: v }), "Contract status saved")}>
                        <SelectTrigger className="h-9 w-28" aria-label={`Status of ${d.title}`}><SelectValue /></SelectTrigger>
                        <SelectContent>{statusItems.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</SelectContent>
                      </Select>
                    ) : null}
                    <span className="text-[13px] text-ink-muted tabular">{d.expiresOn ? `Expires ${formatCalendarDate(d.expiresOn)}` : "No expiry"}</span>
                    {state !== "none" && <StatusPill tone={tone[state]}>{expiryLabel[state]}</StatusPill>}
                    <Button type="button" variant="ghost" size="sm" onClick={() => view(d.id)} disabled={pending} aria-label={`Open ${d.title}`}><Eye className="size-4" aria-hidden /> Open</Button>
                    <Button type="button" variant="ghost" size="sm" disabled={pending} aria-label={`Remove ${d.title}`} onClick={() => setDocToRemove(d.id)}>
                      <Trash2 className="size-4" aria-hidden /> Remove
                    </Button>
                    <ConfirmDialog open={docToRemove === d.id} onOpenChange={(o) => !o && setDocToRemove(null)} title={`Remove ${d.title}?`} description="The file and its expiry reminder are deleted." confirmLabel="Remove document" pending={pending} onConfirm={() => act(() => removeComplianceDocument({ id: d.id }), "Document removed")} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </GlassPanel>

      <GlassPanel as="section" aria-labelledby="cp-req" className="space-y-3 p-5" data-testid="coi-required-list">
        <h2 id="cp-req" className="font-heading text-lg font-medium text-ink">Clients that need a certificate</h2>
        <p className="text-[13px] text-ink-muted">A project for a client marked here can&apos;t start without an unexpired certificate on file. Only the owner can start one anyway, with a reason.</p>
        {accounts.length === 0 ? (
          <p className="text-sm text-ink-muted">Clients appear here once a bid has a company on it.</p>
        ) : (
          <ul className="divide-y divide-hairline">
            {accounts.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 py-2">
                <Label htmlFor={`coi-${a.id}`} className="text-sm text-ink">{a.name}</Label>
                <Checkbox id={`coi-${a.id}`} checked={a.coiRequired} disabled={pending} onCheckedChange={(v) => act(() => setAccountCoiRequired({ accountId: a.id, required: v === true }), v === true ? "Certificate now required" : "Certificate no longer required")} aria-label={`${a.name} needs a certificate`} data-testid={`coi-required-${a.id}`} />
              </li>
            ))}
          </ul>
        )}
      </GlassPanel>
    </div>
  );
}
