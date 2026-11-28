import { z } from "zod";
import type { HistoryPayload, HistoryReviewItem } from "../custom-ts-backend/endpoints/sourcing.ts";
import type { HistoryMailbox } from "../payloadcms-config-backend/endpoints/sourcing-data.ts";

export const historyMailbox = z.object({
  mailbox: z.string(),
  provider: z.enum(["Outlook", "Gmail", "WhatsApp"]),
  from: z.number(),
  to: z.number(),
  emails: z.number(),
  attachments: z.number(),
}) satisfies z.ZodType<HistoryMailbox>;

export const historyReviewItem = z.object({
  id: z.string(),
  key: z.string(),
  kind: z.string(),
  question: z.string(),
  proposal: z.string(),
  confidence: z.number(),
  mailbox: z.string(),
  receivedAt: z.string(),
  subject: z.string(),
  fromName: z.string(),
  decision: z.string(),
  reviewedBy: z.string(),
}) satisfies z.ZodType<HistoryReviewItem>;

const supplier = z.object({
  name: z.string(),
  city: z.string(),
  quoted: z.number(),
  ordered: z.number(),
  categories: z.string(),
  known: z.boolean(),
});

const price = z.object({
  item: z.string(),
  supplier: z.string(),
  price: z.number().optional(),
  currency: z.string(),
  per: z.string(),
  quotedAt: z.string(),
  validDays: z.number(),
  ordered: z.boolean(),
});

export const historyPayload = z.object({
  status: z.string(),
  approved: z.boolean(),
  approvedBy: z.string(),
  organised: z.boolean(),
  canApprove: z.boolean(),
  approvers: z.array(z.string()),
  canSeePrices: z.boolean(),
  mailboxes: z.array(historyMailbox),
  perYear: z.object({ labels: z.array(z.string()), values: z.array(z.number()) }),
  scanned: z.number(),
  dedup: z.array(z.object({ label: z.string(), count: z.number() })),
  kept: z.number(),
  totals: z.object({
    customers: z.number(),
    vessels: z.number(),
    suppliers: z.number(),
    prices: z.number(),
    pricesWithoutPo: z.number(),
    rfqThreads: z.number(),
    quotations: z.number(),
  }),
  customers: z.array(
    z.object({
      name: z.string(),
      country: z.string(),
      years: z.string(),
      rfqs: z.number(),
      vessels: z.number(),
      known: z.boolean(),
    }),
  ),
  vessels: z.array(
    z.object({
      name: z.string(),
      imo: z.string(),
      fleet: z.string(),
      ports: z.string(),
      calls: z.number(),
      known: z.boolean(),
    }),
  ),
  suppliers: z.array(
    z.union([supplier.extend({ domain: z.undefined().optional() }), supplier.extend({ domain: z.string() })]),
  ),
  prices: z.array(
    z.union([price.extend({ product: z.string() }), price.extend({ product: z.undefined().optional() })]),
  ),
  review: z.array(historyReviewItem),
  pending: z.number(),
  created: z.array(z.object({ kind: z.string(), name: z.string(), href: z.string() })),
}) satisfies z.ZodType<HistoryPayload>;
