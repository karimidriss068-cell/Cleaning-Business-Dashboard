import { z } from "zod";

const count = z.number().int().min(0);

/** What the owner edits: placeholders for the commercial goal math. Dollars arrive as integer cents. */
export const goalAssumptionsSchema = z.object({
  avgProjectValueCents: z.number().int().min(1, "Enter an amount above zero").max(100_000_000_000),
  winRateBps: z.number().int().min(1, "Between 0.01% and 100%").max(10000, "Between 0.01% and 100%"),
  netMarginBps: z.number().int().min(1, "Between 0.01% and 100%").max(10000, "Between 0.01% and 100%"),
  bidsPerMonth: z.number().int().min(1, "At least 1").max(200, "At most 200"),
  sellingHoursPerWeek: z.number().int().min(1, "At least 1 hour").max(100, "At most 100"),
  sellingMinutesPerBid: z.number().int().min(0, "Zero or more").max(6000, "At most 6000"),
});
export type GoalAssumptionsInput = z.infer<typeof goalAssumptionsSchema>;

/** What `commercial_goal_inputs()` returns. */
export const commercialGoalInputsSchema = z.object({
  today: z.string(),
  monthStart: z.string(),
  winsMonth: count,
  bidsSentMonth: count,
  settings: goalAssumptionsSchema.extend({ revenueGoalCents: count, profitGoalCents: count }),
});
export type CommercialGoalInputs = z.infer<typeof commercialGoalInputsSchema>;
