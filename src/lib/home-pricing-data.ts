import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { homePricingSnapshotSchema, type HomePricingSnapshot } from "@/lib/schemas/home-pricing";

/** The home cleaning prices, or null when the caller isn't office staff (cleaners get nothing). */
export async function loadHomePricing(supabase: SupabaseClient<Database>): Promise<HomePricingSnapshot | null> {
  const { data, error } = await supabase.rpc("home_pricing_snapshot");
  if (error || data === null) return null;
  const parsed = homePricingSnapshotSchema.safeParse(data);
  if (!parsed.success) throw new Error("Home cleaning prices didn't have the expected shape");
  return parsed.data;
}
