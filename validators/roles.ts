import { z } from "zod";
import type { RolesView, Routing } from "../custom-ts-backend/endpoints/platform.ts";
import { person } from "./case-overview.ts";

export const routing = z.object({
  at: z.string(),
  atText: z.string(),
  inHours: z.boolean(),
  routedTo: person.nullable(),
  backup: person.nullable(),
  senior: z.array(person),
  escalateAfterMinutes: z.number(),
  reason: z.string(),
}) satisfies z.ZodType<Routing>;

export const rolesView = z.object({
  permissions: z.array(z.object({ key: z.string(), label: z.string(), enforced: z.string() })),
  checks: z.array(z.object({ label: z.string(), pass: z.boolean(), detail: z.string() })),
}) satisfies z.ZodType<RolesView>;
