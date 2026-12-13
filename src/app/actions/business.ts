"use server";

import { revalidatePath } from "next/cache";
import { financeContext } from "@/lib/finance-auth";
import { invalid, mapFinanceError, notSignedIn, type FinanceResult } from "@/lib/schemas/finance";
import { serviceAreaSchema } from "@/lib/schemas/business";

/** Owner/admin: where the business works. Validated here and again by the database function, which logs it. */
export async function saveServiceArea(input: unknown): Promise<FinanceResult> {
  const p = serviceAreaSchema.safeParse(input);
  if (!p.success) return invalid(p.error.issues[0]?.message ?? "Check the lists");
  const ctx = await financeContext();
  if (!ctx) return notSignedIn;
  const { error } = await ctx.supabase.rpc("save_service_area", { p_zips: p.data.zips, p_cities: p.data.cities });
  if (error) return mapFinanceError(error);
  revalidatePath("/settings");
  return { ok: true };
}
