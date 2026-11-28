import { z } from "zod";
import type { AutomationsView } from "../custom-ts-backend/endpoints/platform.ts";

export const automationsView = z.object({
  review: z.array(
    z.object({
      id: z.string(),
      kind: z.enum(["exception", "message", "line"]),
      title: z.string(),
      detail: z.string(),
      href: z.string(),
      confidence: z.number().optional(),
    }),
  ),
  stats: z.object({ rules: z.number(), enabled: z.number(), ai: z.number(), review: z.number() }),
}) satisfies z.ZodType<AutomationsView>;
