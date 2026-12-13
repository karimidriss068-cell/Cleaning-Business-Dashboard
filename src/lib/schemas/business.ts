import { z } from "zod";

export const serviceAreaSchema = z.object({
  zips: z.array(z.string().regex(/^\d{5}$/, "Zip codes are 5 digits")).max(500, "Up to 500 zip codes"),
  cities: z.array(z.string().trim().min(1).max(80, "Keep each city under 80 characters")).max(100, "Up to 100 cities"),
});
export type ServiceAreaInput = z.infer<typeof serviceAreaSchema>;
