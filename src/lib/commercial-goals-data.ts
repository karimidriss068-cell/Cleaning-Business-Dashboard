import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { commercialGoalInputsSchema, type CommercialGoalInputs } from "@/lib/schemas/commercial-goals";

/** Wins and bids so far this month plus the editable goal assumptions. Any office role; counts only. */
export async function loadCommercialGoal(db: SupabaseClient<Database>): Promise<CommercialGoalInputs> {
  const { data, error } = await db.rpc("commercial_goal_inputs");
  if (error) throw new Error(`Loading the commercial goal failed: ${error.message}`);
  const parsed = commercialGoalInputsSchema.safeParse(data);
  if (!parsed.success) throw new Error(`The commercial goal had an unexpected shape: ${parsed.error.issues[0]?.message ?? "unknown"}`);
  return parsed.data;
}
