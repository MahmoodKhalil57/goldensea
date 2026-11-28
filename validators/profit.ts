import { z } from "zod";
import type { Source } from "../payloadcms-config-backend/endpoints/insights-shared.ts";
import type {
  CaseProfit,
  CloseCheck,
  LineState,
  ProfitClaim,
  ProfitFx,
  ProfitLine,
} from "../custom-ts-backend/endpoints/profit.ts";

const source = z.object({ label: z.string(), href: z.string() }) satisfies z.ZodType<Source>;

export const lineState = z.enum(["Estimate", "Billed", "Confirmed", "Not applicable"]) satisfies z.ZodType<LineState>;

export const profitLine = z.object({
  kind: z.enum(["goods", "charge", "claim"]),
  label: z.string(),
  detail: z.string(),
  expected: z.number(),
  actual: z.number().optional(),
  state: lineState,
  note: z.string().optional(),
  href: z.string().optional(),
}) satisfies z.ZodType<ProfitLine>;

export const profitFx = z.object({
  label: z.string(),
  amount: z.string(),
  quoteRate: z.number(),
  rate: z.number(),
  difference: z.number(),
  realised: z.boolean(),
  href: z.string().optional(),
}) satisfies z.ZodType<ProfitFx>;

export const profitClaim = z.object({
  ref: z.string(),
  title: z.string(),
  against: z.string(),
  amount: z.number(),
  settled: z.boolean(),
  creditNote: z.string(),
  note: z.string(),
  href: z.string().optional(),
}) satisfies z.ZodType<ProfitClaim>;

export const closeCheck = z.object({
  key: z.enum(["bills", "deliveries", "einvoice", "paid", "claims", "actuals"]),
  label: z.string(),
  ok: z.boolean(),
  detail: z.string(),
  sources: z.array(source),
  action: z.enum(["actuals", "receipt", "claim"]).optional(),
  actionLabel: z.string().optional(),
}) satisfies z.ZodType<CloseCheck>;

export const caseProfit = z.object({
  id: z.string(),
  caseId: z.string(),
  customer: z.string(),
  vessel: z.string(),
  stage: z.string(),
  closed: z.boolean(),
  closedAt: z.string().optional(),
  costed: z.boolean(),
  currency: z.string(),
  quoteRate: z.number(),
  currentRate: z.number(),
  expected: z.object({ revenue: z.number(), cost: z.number(), profit: z.number(), margin: z.number() }),
  actual: z.object({
    revenue: z.number(),
    cost: z.number(),
    profit: z.number(),
    margin: z.number(),
    final: z.boolean(),
  }),
  lines: z.array(profitLine),
  fx: z.array(profitFx),
  fxTotal: z.number(),
  claims: z.array(profitClaim),
  checks: z.array(closeCheck),
  canAct: z.boolean(),
  canClose: z.boolean(),
  receipt: z
    .object({ invoice: z.string(), number: z.string(), amount: z.number(), currency: z.string(), rate: z.number() })
    .optional(),
}) satisfies z.ZodType<CaseProfit>;
