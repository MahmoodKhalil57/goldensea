import { z } from "zod";
import type { UsageLine, UsageView } from "../custom-ts-frontend/endpoints/service.ts";

export const usageLine = z.object({
  line: z.string(),
  measure: z.string(),
  used: z.number(),
  fullUse: z.number(),
  pace: z.number(),
}) satisfies z.ZodType<UsageLine>;

export const usageView = z.object({
  month: z.string(),
  day: z.number(),
  days: z.number(),
  lines: z.array(usageLine),
  measured: z.object({
    documents: z.number(),
    documentsFullUse: z.number(),
    calls: z.number(),
    repliesAutomatic: z.number(),
    hoursSaved: z.number(),
    minutesPerDocument: z.number(),
    repliesMatched: z.number(),
    reviewed: z.number(),
    waitingForReview: z.number(),
  }),
}) satisfies z.ZodType<UsageView>;
