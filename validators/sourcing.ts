import { z } from "zod";
import type {
  CaseLine,
  CaseRfqRow,
  CaseRfqsPayload,
  ReplyEvent,
  RfqDraft,
  RfqPlan,
  RfqScheduleStep,
} from "../custom-ts-backend/endpoints/sourcing.ts";

export const rfqScheduleStep = z.object({
  label: z.string(),
  at: z.string(),
  state: z.enum(["done", "next", "planned", "skipped"]),
}) satisfies z.ZodType<RfqScheduleStep>;

export const caseRfqRow = z.object({
  id: z.string(),
  reference: z.string(),
  supplier: z.object({ name: z.string() }),
  lineNos: z.array(z.number()),
  status: z.string(),
  escalated: z.boolean(),
  schedule: z.array(rfqScheduleStep),
}) satisfies z.ZodType<CaseRfqRow>;

export const caseLine = z.object({
  lineNo: z.number(),
  description: z.string(),
  qty: z.number(),
  unit: z.string(),
  store: z.string(),
  category: z.string(),
  status: z.string(),
  exactBrand: z.boolean(),
  impa: z.string(),
  held: z.string(),
  offers: z.number(),
  rfqs: z.array(z.string()),
}) satisfies z.ZodType<CaseLine>;

export const replyEvent = z.object({
  reference: z.string(),
  supplier: z.string(),
  subject: z.string(),
  outcome: z.enum(["Replied", "Declined", "Reminder sent", "Escalated", "New supplier saved"]),
  detail: z.string(),
}) satisfies z.ZodType<ReplyEvent>;

export const rfqDraft = z.object({
  supplier: z.string(),
  supplierName: z.string(),
  city: z.string(),
  category: z.string(),
  lineNos: z.array(z.number()),
  reference: z.string(),
  note: z.string(),
  preview: z.object({ to: z.string(), subject: z.string(), body: z.string() }),
}) satisfies z.ZodType<RfqDraft>;

export const rfqPlan = z.object({
  mode: z.enum(["split", "full"]),
  dueAt: z.string(),
  drafts: z.array(rfqDraft),
  held: z.array(z.object({ lineNo: z.number(), reason: z.string() })),
  skipped: z.array(z.string()),
}) satisfies z.ZodType<RfqPlan>;

export const newSupplier = z.object({
  id: z.string(),
  name: z.string(),
  city: z.string(),
  source: z.string(),
  prices: z.array(
    z.object({
      description: z.string(),
      price: z.number().optional(),
      currency: z.string(),
      per: z.string(),
      quotedAt: z.string(),
      validUntil: z.string(),
    }),
  ),
}) satisfies z.ZodType<CaseRfqsPayload["newSuppliers"][number]>;

export const caseRfqsPayload = z.object({
  case: z.object({
    id: z.string(),
    caseId: z.string(),
    vessel: z.string(),
    port: z.string(),
    deadline: z.string(),
    owner: z.string(),
    ownerName: z.string(),
    stage: z.string(),
  }),
  lines: z.array(caseLine),
  rfqs: z.array(caseRfqRow),
  newSuppliers: z.array(newSupplier),
  canSeeCosts: z.boolean(),
  arrivals: z.array(replyEvent),
  plan: rfqPlan.nullable(),
  canSource: z.boolean(),
}) satisfies z.ZodType<CaseRfqsPayload>;
