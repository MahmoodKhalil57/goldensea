import { z } from "zod";
import type { Flag, Pricing, PricingRow } from "../custom-ts-backend/endpoints/commercial.ts";
import type { Visuals } from "../custom-ts-frontend/endpoints/visuals.ts";

const tone = z.enum(["error", "warning", "info", "success", "neutral"]);

export const visuals = z.object({
  today: z.string(),
  month: z.string(),
  deadlines: z.array(
    z.object({
      label: z.string(),
      due: z.string(),
      from: z.string(),
      supporting: z.string(),
      href: z.string().optional(),
    }),
  ),
  calendar: z.array(
    z.object({
      date: z.string(),
      label: z.string(),
      href: z.string().optional(),
      tone: z.enum(["neutral", "warning", "error", "success"]),
    }),
  ),
  targets: z.array(
    z.object({
      label: z.string(),
      value: z.number(),
      max: z.number(),
      target: z.number(),
      bands: z.array(z.number()),
      valueText: z.string(),
      targetText: z.string(),
      lowerIsBetter: z.boolean().optional(),
    }),
  ),
  turnaround: z.number(),
  ack: z.number(),
  money: z.boolean(),
  receivables: z.array(z.object({ label: z.string(), value: z.number() })),
  gp: z.array(z.object({ label: z.string(), value: z.number(), total: z.boolean().optional() })),
}) satisfies z.ZodType<Visuals>;

export const flag = z.object({
  tone,
  text: z.string(),
  type: z.string().optional(),
}) satisfies z.ZodType<Flag>;

export const pricingRow = z.object({
  lineNo: z.number(),
  description: z.string(),
  store: z.string(),
  sourcing: z.string(),
  costEGP: z.number(),
  allocEGP: z.number(),
  landedEGP: z.number(),
  marginPct: z.number(),
  targetPct: z.number(),
  minPct: z.number(),
  sellEGP: z.number(),
  profitEGP: z.number(),
  markupPct: z.number(),
  sellQuote: z.number(),
  unitQuote: z.number(),
  quoteQty: z.number(),
  quoteUnit: z.string(),
  quoteDescription: z.string(),
  partNo: z.string(),
  lead: z.string(),
  alternative: z.boolean(),
  accepted: z.boolean(),
  inputVatEGP: z.number(),
  checks: z.array(flag),
}) satisfies z.ZodType<PricingRow>;

export const pricing = z.object({
  id: z.string(),
  caseId: z.string(),
  customer: z.string(),
  currency: z.string(),
  fx: z.number(),
  fxLabel: z.string(),
  allocation: z.string(),
  discountPct: z.number(),
  policy: z.object({ targetPct: z.number(), minPct: z.number(), maxDiscountPct: z.number() }),
  charges: z.array(z.object({ label: z.string(), amountEGP: z.number(), status: z.string() })),
  chargesEGP: z.number(),
  rows: z.array(pricingRow),
  unpriced: z.array(z.object({ lineNo: z.number(), description: z.string(), status: z.string(), tone })),
  totals: z.object({
    costEGP: z.number(),
    landedEGP: z.number(),
    grossEGP: z.number(),
    discountEGP: z.number(),
    sellEGP: z.number(),
    sellQuote: z.number(),
    profitEGP: z.number(),
    marginPct: z.number(),
    markupPct: z.number(),
    inputVatEGP: z.number(),
  }),
  exceptions: z.array(z.string()),
  approvalType: z.string(),
  quotation: z.object({ id: z.string(), number: z.string(), status: z.string() }).optional(),
  approval: z.object({ id: z.string(), title: z.string(), status: z.string() }).optional(),
}) satisfies z.ZodType<Pricing>;
