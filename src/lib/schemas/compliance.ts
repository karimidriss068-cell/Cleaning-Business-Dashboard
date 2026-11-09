import { z } from "zod";
import { COMPLIANCE_KINDS, CONTRACT_STATUSES } from "@/lib/compliance";

const uuid = z.string().uuid();
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a date like 2026-12-31");
const optionalUuid = z.string().uuid().nullish().transform((v) => v ?? null);
const optionalDay = day.nullish().transform((v) => v || null);

export const MAX_COMPLIANCE_BYTES = 10 * 1024 * 1024;
export const COMPLIANCE_FILE_TYPES: Record<string, string> = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png" };

/** The fields next to the file on the upload form. Dollar amounts, policy numbers and TINs are never asked for. */
export const complianceUploadSchema = z
  .object({
    kind: z.enum(COMPLIANCE_KINDS, { message: "Choose what kind of document this is" }),
    title: z.string().trim().min(1, "Give it a short title").max(160, "Keep the title under 160 characters"),
    accountId: optionalUuid,
    projectId: optionalUuid,
    bidId: optionalUuid,
    issuedOn: optionalDay,
    expiresOn: optionalDay,
    contractStatus: z.enum(CONTRACT_STATUSES).nullish().transform((v) => v ?? null),
    notes: z.string().trim().max(300, "Notes can be up to 300 characters").nullish().transform((v) => v || null),
  })
  .superRefine((v, ctx) => {
    if (v.kind === "client_coi" && !v.accountId && !v.projectId) ctx.addIssue({ code: "custom", path: ["accountId"], message: "Choose the client this certificate is for" });
    if (v.issuedOn && v.expiresOn && v.expiresOn < v.issuedOn) ctx.addIssue({ code: "custom", path: ["expiresOn"], message: "The expiry date is before the issue date" });
    if (v.contractStatus && v.kind !== "contract") ctx.addIssue({ code: "custom", path: ["contractStatus"], message: "Only contracts have a status" });
  });
export type ComplianceUploadInput = z.infer<typeof complianceUploadSchema>;

export const complianceIdSchema = z.object({ id: uuid });
export const contractStatusSchema = z.object({ id: uuid, status: z.enum(CONTRACT_STATUSES) });
export const coiRequiredSchema = z.object({ accountId: uuid, required: z.boolean() });
