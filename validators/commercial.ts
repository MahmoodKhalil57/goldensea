import type { Doc } from "saastemlycrm-design-system/contracts";
import { z } from "zod";
import type {
  CmpLine,
  CmpOffer,
  CmpPart,
  CompareWithDrafts,
  CorrectionDraft,
  Flag,
  Pricing,
  PricingRow,
  QuoteDoc,
  QuoteView,
  Tone,
} from "../payloadcms-config/endpoints/commercial.ts";

export const tone = z.enum(["error", "warning", "info", "success", "neutral"]) satisfies z.ZodType<Tone>;

export const flag = z.object({
  tone,
  text: z.string(),
  type: z.string().optional(),
}) satisfies z.ZodType<Flag>;

export const cmpOffer = z.object({
  id: z.string(),
  kind: z.enum(["supplier", "stock", "agency"]),
  supplier: z.string(),
  supplierNote: z.string(),
  version: z.number(),
  superseded: z.boolean(),
  offered: z.string(),
  price: z.number(),
  currency: z.string(),
  per: z.string(),
  baseQty: z.number(),
  coverage: z.number(),
  goodsEGP: z.number(),
  freightEGP: z.number(),
  freightNote: z.string(),
  landedEGP: z.number(),
  unitPerBase: z.number(),
  landedPerBase: z.number(),
  leadDays: z.number(),
  readyBy: z.string(),
  validUntil: z.string(),
  terms: z.string(),
  basis: z.string(),
  expiry: z.string(),
  compliance: z.string(),
  flags: z.array(flag),
  blocked: z.boolean(),
  needsAcceptance: z.boolean(),
  shelfShort: z.boolean(),
  newSupplier: z.boolean(),
  correctable: z.boolean(),
  correctedBy: z.string().optional(),
}) satisfies z.ZodType<CmpOffer>;

export const cmpPart = z.object({
  offer: z.string(),
  qty: z.number(),
}) satisfies z.ZodType<CmpPart>;

export const cmpLine = z.object({
  lineNo: z.number(),
  description: z.string(),
  requested: z.string(),
  rules: z.string(),
  qty: z.number(),
  unit: z.string(),
  baseUnit: z.string(),
  baseQty: z.number(),
  status: z.string(),
  statusTone: tone,
  missing: z.string(),
  offers: z.array(cmpOffer),
  best: z.string().optional(),
  cheapestUnit: z.string().optional(),
  split: z.object({ parts: z.array(cmpPart), costEGP: z.number(), savesEGP: z.number(), text: z.string() }).optional(),
  selection: z.object({
    parts: z.array(cmpPart),
    reason: z.string(),
    customerAccepted: z.boolean(),
    inferred: z.boolean(),
    bestFit: z.boolean(),
  }),
  others: z.array(z.object({ supplier: z.string(), status: z.string(), note: z.string(), tone })),
}) satisfies z.ZodType<CmpLine>;

export const correctionDraft = z.object({
  to: z.string(),
  subject: z.string(),
  body: z.string(),
  status: z.string(),
  sent: z.boolean(),
}) satisfies z.ZodType<CorrectionDraft>;

export const compareWithDrafts = z.object({
  id: z.string(),
  caseId: z.string(),
  vessel: z.string(),
  port: z.string(),
  eta: z.string(),
  daysToEta: z.number(),
  fxLabel: z.string(),
  lines: z.array(cmpLine),
  drafts: z.record(z.string(), correctionDraft),
}) satisfies z.ZodType<CompareWithDrafts>;

export const correction = z.object({
  offer: cmpOffer,
  draft: correctionDraft,
}) satisfies z.ZodType<{ offer: CmpOffer; draft: CorrectionDraft }>;

export const withId = z.object({ id: z.string() }) satisfies z.ZodType<{ id: string }>;

export const doc = z.looseObject({ id: z.string() }) satisfies z.ZodType<Doc>;

export const docs = z.object({ docs: z.array(doc) }) satisfies z.ZodType<{ docs: Doc[] }>;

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

export const quoteDoc = z.object({
  id: z.string(),
  number: z.string(),
  version: z.number(),
  status: z.string(),
  decision: z.string().optional(),
  currency: z.string(),
  fxRate: z.number().optional(),
  discountPct: z.number().optional(),
  totalExVat: z.number().optional(),
  validUntil: z.string().optional(),
  paymentTerms: z.string().optional(),
  deliveryTerms: z.string().optional(),
  remarks: z.string().optional(),
  createdAt: z.string().optional(),
  lines: z.array(z.unknown()).optional(),
  submission: z
    .object({
      method: z.string().optional(),
      submittedAt: z.string().optional(),
      followUpAt: z.string().optional(),
      portalCheck: z.array(z.unknown()).optional(),
    })
    .optional(),
  versions: z
    .array(z.object({ id: z.string(), number: z.string(), version: z.number(), status: z.string() }))
    .optional(),
}) satisfies z.ZodType<QuoteDoc>;

export const quoteView = z.object({
  quotation: quoteDoc,
  case: z.object({
    id: z.string(),
    caseId: z.string(),
    customer: z.string(),
    attention: z.string(),
    email: z.string(),
    customerRef: z.string(),
    vessel: z.string(),
    imo: z.string(),
    port: z.string(),
    eta: z.string(),
    portal: z.string(),
  }),
  fx: z.number(),
  step: z.number(),
  stepLabel: z.string(),
  can: z.object({
    requestApproval: z.boolean(),
    approve: z.boolean(),
    send: z.boolean(),
    revise: z.boolean(),
    decide: z.boolean(),
    portalCheck: z.boolean(),
  }),
  approvalId: z.string().optional(),
  why: z.object({ approve: z.string(), send: z.string() }),
  preparedBy: z.string(),
  approvedBy: z.string(),
}) satisfies z.ZodType<QuoteView>;
