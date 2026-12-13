import { z } from "zod";

/** What public_intake_context() tells the public form: which request types to offer and where the business works. */
export const intakeContextSchema = z.object({
  commercialEnabled: z.boolean(),
  zips: z.array(z.string()),
  cities: z.array(z.string()),
});
export type IntakeContext = z.infer<typeof intakeContextSchema>;
export const NO_CONTEXT: IntakeContext = { commercialEnabled: false, zips: [], cities: [] };
