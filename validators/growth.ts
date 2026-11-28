import { z } from "zod";
import type { Fleet, FleetVessel, Growth } from "../custom-ts-backend/endpoints/growth-crm.ts";

export const fleetVessel = z.object({
  name: z.string(),
  imo: z.string(),
  type: z.string(),
  href: z.string().optional(),
  supplied: z.boolean(),
}) satisfies z.ZodType<FleetVessel>;

export const fleet = z.object({
  company: z.string(),
  href: z.string(),
  relation: z.string(),
  tone: z.enum(["error", "warning", "info", "success", "neutral"]),
  fleetSize: z.number(),
  vessels: z.array(fleetVessel),
}) satisfies z.ZodType<Fleet>;

export const growth = z.object({
  fleets: z.array(fleet),
}) satisfies z.ZodType<Growth>;
