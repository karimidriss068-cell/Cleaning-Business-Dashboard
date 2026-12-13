import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { ServiceArea } from "@/lib/service-area";

export type BusinessProfile = { serviceArea: ServiceArea; commercialEnabled: boolean };

/**
 * The business profile, read once per request. Office roles can read it; for a cleaner (no access) or a failed
 * read it falls back to "commercial off, no service area", the safe default.
 */
export const loadBusinessProfile = cache(async (): Promise<BusinessProfile> => {
  const supabase = await createClient();
  const { data } = await supabase.from("business_profile").select("service_zips, service_cities, commercial_enabled").maybeSingle();
  return { serviceArea: { zips: data?.service_zips ?? [], cities: data?.service_cities ?? [] }, commercialEnabled: data?.commercial_enabled === true };
});

export const isCommercialEnabled = async (): Promise<boolean> => (await loadBusinessProfile()).commercialEnabled;

/** For pages: with commercial bidding off these screens don't exist. */
export async function requireCommercial(): Promise<void> {
  if (!(await isCommercialEnabled())) notFound();
}

/** For pages that have a sensible home to go back to instead of a 404. */
export async function requireCommercialOr(path: string): Promise<void> {
  if (!(await isCommercialEnabled())) redirect(path);
}

/** For server actions: the same refusal in the shape the finance actions return. */
export async function commercialOffResult(): Promise<{ ok: false; code: "not_allowed"; message: string } | null> {
  return (await isCommercialEnabled()) ? null : { ok: false, code: "not_allowed", message: "Commercial bidding is turned off." };
}
