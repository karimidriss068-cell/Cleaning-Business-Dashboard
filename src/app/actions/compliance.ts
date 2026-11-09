"use server";

import { revalidatePath } from "next/cache";
import type { z } from "zod";
import { financeContext } from "@/lib/finance-auth";
import { invalid, mapFinanceError, notSignedIn, type FinanceResult } from "@/lib/schemas/finance";
import { COMPLIANCE_FILE_TYPES, MAX_COMPLIANCE_BYTES, coiRequiredSchema, complianceIdSchema, complianceUploadSchema, contractStatusSchema } from "@/lib/schemas/compliance";

// Owner/admin only. The file goes to the private compliance-documents bucket first, then the database function
// records it (and checks the file is really there); if recording fails the file is removed again.

const first = (e: z.ZodError) => e.issues[0]?.message ?? "Check the form";
const BUCKET = "compliance-documents";
function refresh() {
  revalidatePath("/settings/compliance");
  revalidatePath("/command-center");
  revalidatePath("/projects");
}
const forbidden = { ok: false as const, code: "forbidden" as const, message: "Only the owner or an admin can use compliance documents." };

export async function uploadComplianceDocument(formData: FormData): Promise<FinanceResult> {
  const text = (k: string) => {
    const v = formData.get(k);
    return typeof v === "string" && v !== "" ? v : undefined;
  };
  const p = complianceUploadSchema.safeParse({
    kind: text("kind"), title: text("title"), accountId: text("accountId"), projectId: text("projectId"), bidId: text("bidId"),
    issuedOn: text("issuedOn"), expiresOn: text("expiresOn"), contractStatus: text("contractStatus"), notes: text("notes"),
  });
  if (!p.success) return invalid(first(p.error));
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return invalid("Choose a file to upload");
  const ext = COMPLIANCE_FILE_TYPES[file.type];
  if (!ext) return invalid("Upload a PDF, JPG or PNG");
  if (file.size > MAX_COMPLIANCE_BYTES) return invalid("That file is over 10 MB");
  const ctx = await financeContext();
  if (!ctx) return notSignedIn;
  if (!ctx.isAdmin) return forbidden;
  const path = `${p.data.kind}/${crypto.randomUUID()}.${ext}`;
  const up = await ctx.supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type, upsert: false });
  if (up.error) return { ok: false, code: "error", message: "The upload didn't go through. Try again." };
  const { error } = await ctx.supabase.rpc("record_compliance_document", {
    p_kind: p.data.kind, p_title: p.data.title, p_storage_path: path,
    p_account_id: p.data.accountId ?? undefined, p_project_id: p.data.projectId ?? undefined, p_bid_id: p.data.bidId ?? undefined,
    p_issued_on: p.data.issuedOn ?? undefined, p_expires_on: p.data.expiresOn ?? undefined,
    p_contract_status: p.data.kind === "contract" ? (p.data.contractStatus ?? undefined) : undefined, p_notes: p.data.notes ?? undefined,
  });
  if (error) {
    await ctx.supabase.storage.from(BUCKET).remove([path]);
    return mapFinanceError(error);
  }
  refresh();
  return { ok: true };
}

export async function removeComplianceDocument(input: unknown): Promise<FinanceResult> {
  const p = complianceIdSchema.safeParse(input);
  if (!p.success) return invalid(first(p.error));
  const ctx = await financeContext();
  if (!ctx) return notSignedIn;
  const { data, error } = await ctx.supabase.rpc("remove_compliance_document", { p_id: p.data.id });
  if (error) return mapFinanceError(error);
  await ctx.supabase.storage.from(BUCKET).remove([data]);
  refresh();
  return { ok: true };
}

/** A short-lived link to open a document (owner/admin only). */
export async function complianceViewUrl(input: unknown): Promise<FinanceResult<{ url: string }>> {
  const p = complianceIdSchema.safeParse(input);
  if (!p.success) return invalid(first(p.error));
  const ctx = await financeContext();
  if (!ctx) return notSignedIn;
  if (!ctx.isAdmin) return forbidden;
  const { data: doc } = await ctx.supabase.from("compliance_documents").select("storage_path").eq("id", p.data.id).maybeSingle();
  if (!doc) return invalid("Document not found");
  const { data, error } = await ctx.supabase.storage.from(BUCKET).createSignedUrl(doc.storage_path, 60);
  if (error || !data) return { ok: false, code: "error", message: "Couldn't open that file." };
  return { ok: true, url: data.signedUrl };
}

export async function setContractStatus(input: unknown): Promise<FinanceResult> {
  const p = contractStatusSchema.safeParse(input);
  if (!p.success) return invalid(first(p.error));
  const ctx = await financeContext();
  if (!ctx) return notSignedIn;
  const { error } = await ctx.supabase.rpc("set_contract_status", { p_id: p.data.id, p_status: p.data.status });
  if (error) return mapFinanceError(error);
  refresh();
  return { ok: true };
}

export async function setAccountCoiRequired(input: unknown): Promise<FinanceResult> {
  const p = coiRequiredSchema.safeParse(input);
  if (!p.success) return invalid(first(p.error));
  const ctx = await financeContext();
  if (!ctx) return notSignedIn;
  const { error } = await ctx.supabase.rpc("set_account_coi_required", { p_account_id: p.data.accountId, p_required: p.data.required });
  if (error) return mapFinanceError(error);
  refresh();
  return { ok: true };
}
