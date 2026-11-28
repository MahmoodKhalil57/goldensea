import { z } from "zod";
import type {
  ExtractionResult,
  InboxDetail,
  InboxMessage,
  InboxPayload,
} from "../custom-ts-backend/endpoints/sourcing.ts";
import type { ExtractedField, ExtractedLine } from "../payloadcms-config-backend/endpoints/sourcing-data.ts";

const caseRef = z.object({ id: z.string(), caseId: z.string() });

export const inboxMessage = z.object({
  id: z.string(),
  channel: z.string(),
  mailbox: z.string(),
  via: z.string(),
  receivedAt: z.string(),
  from: z.string(),
  fromName: z.string(),
  subject: z.string(),
  body: z.string(),
  files: z.array(z.object({ name: z.string(), kind: z.string(), note: z.string() })),
  classification: z.string(),
  status: z.string(),
  messageId: z.string(),
  createdCase: caseRef.optional(),
  match: z.object({ case: caseRef.optional(), reviewedBy: z.string() }).optional(),
  acknowledgedAt: z.string(),
  urgency: z.number(),
}) satisfies z.ZodType<InboxMessage>;

export const extractedField = z.object({
  field: z.string(),
  value: z.string(),
  confidence: z.number(),
}) satisfies z.ZodType<ExtractedField>;

export const extractedLine = z.object({
  lineNo: z.number(),
  description: z.string(),
  brand: z.string().optional(),
  partNo: z.string().optional(),
  impa: z.string().optional(),
  issa: z.string().optional(),
  qty: z.number(),
  unit: z.string(),
  store: z.string(),
  source: z.string(),
  confidence: z.number(),
  brandRule: z.enum(["Any", "Preferred brand", "Exact brand"]),
  flag: z.string().optional(),
  originalText: z.string(),
  product: z.string().optional(),
}) satisfies z.ZodType<ExtractedLine>;

export const extractionResult = z.object({
  kind: z.literal("extraction"),
  header: z.array(extractedField),
  lines: z.array(extractedLine),
  missing: z.array(z.string()),
  clarification: z.string(),
  notes: z.array(z.string()),
  assignment: z.object({
    owner: z.string(),
    ownerName: z.string(),
    backup: z.string(),
    backupName: z.string(),
    deadline: z.string(),
    rule: z.string(),
  }),
  acknowledgement: z.object({ subject: z.string(), body: z.string(), manual: z.boolean(), template: z.string() }),
  caseType: z.enum(["rfq", "service"]),
  customerName: z.string(),
  newCustomer: z.boolean(),
  model: z.string(),
}) satisfies z.ZodType<ExtractionResult>;

export const inboxDetail = z.object({
  message: inboxMessage.nullable(),
  rfq: z.boolean(),
  extraction: extractionResult.nullable(),
  canSource: z.boolean(),
}) satisfies z.ZodType<InboxDetail>;

export const inboxPayload = z.object({
  connections: z.array(z.object({ kind: z.string(), account: z.string(), status: z.string() })),
  stats: z.object({ processedToday: z.number(), duplicates: z.number(), review: z.number(), newCount: z.number() }),
}) satisfies z.ZodType<InboxPayload>;

export const open = z.object({ d: inboxDetail });

export const openWithPeople = open.extend({
  users: z.object({ docs: z.array(z.object({ id: z.string(), name: z.unknown().optional() })) }),
});
