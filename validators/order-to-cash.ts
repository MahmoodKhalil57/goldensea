import { z } from "zod";
import type { BookLine, Check } from "../custom-ts-backend/endpoints/operations.ts";
import type { CaseOps, OpsDelivery, OpsPO } from "../custom-ts-backend/endpoints/order-to-cash.ts";

export const bookLine = z.object({
  lineNo: z.number(),
  description: z.string(),
  qty: z.number(),
  unit: z.string(),
  sellPrice: z.number(),
  sources: z
    .array(
      z.object({
        supplier: z.string(),
        qty: z.number(),
        cost: z.number(),
        costCurrency: z.enum(["USD", "EGP", "EUR"]).optional(),
      }),
    )
    .optional(),
  route: z.enum(["warehouse", "dropship", "stock"]),
}) satisfies z.ZodType<BookLine>;

export const check = z.object({
  lineNo: z.number(),
  field: z.string(),
  matches: z.boolean(),
  po: z.string(),
  quote: z.string(),
  resolution: z.string().nullable().optional(),
  evidence: z.unknown().optional(),
  suggestion: z.string().optional(),
}) satisfies z.ZodType<Check>;

export const opsPO = z.object({
  id: z.string(),
  number: z.string(),
  supplier: z.string(),
  supplierName: z.string(),
  status: z.string(),
  recheck: z.array(
    z.object({
      item: z.string(),
      atQuotation: z.string().optional(),
      now: z.string().optional(),
      ok: z.boolean().optional(),
    }),
  ),
  recheckDone: z.boolean().optional(),
}) satisfies z.ZodType<OpsPO>;

export const opsDelivery = z.object({
  id: z.string(),
  number: z.string(),
  drop: z.number(),
  plannedAt: z.string(),
  place: z.string(),
  status: z.string(),
  plan: z.object({
    vehicle: z.string().optional(),
    boardingStaff: z.string().optional(),
    launch: z.string().optional(),
    readyAt: z.string().optional(),
    clearance: z.string().optional(),
  }),
  lines: z.array(
    z.object({ lineNo: z.number(), qty: z.number(), lot: z.string().optional(), description: z.string() }),
  ),
  dispatchedAt: z.string().optional(),
  confirmedAt: z.string().optional(),
  confirmedBy: z.string().optional(),
  proof: z.boolean(),
  shortages: z.string().optional(),
  invoice: z.string().nullable(),
}) satisfies z.ZodType<OpsDelivery>;

export const caseOps = z.object({
  case: z.object({
    id: z.string(),
    caseId: z.string(),
    vessel: z.string(),
    port: z.string().optional(),
    eta: z.string().optional(),
    agent: z.string(),
    stage: z.string(),
    owner: z.string(),
    nextAction: z.string().optional(),
    blocker: z.string().optional(),
    currency: z.string(),
  }),
  canSeeCosts: z.boolean(),
  canFinance: z.boolean(),
  isManagement: z.boolean(),
  lines: z.array(bookLine),
  customerPo: z
    .object({
      id: z.string(),
      number: z.string(),
      receivedAt: z.string().optional(),
      billingEntity: z.string().optional(),
      quotation: z.string(),
      status: z.string(),
      openMismatches: z.number(),
      checks: z.array(check),
      unawarded: z.array(z.object({ lineNo: z.number(), outcome: z.string(), reason: z.string().optional() })),
    })
    .nullable(),
  poExpected: z.boolean(),
  orderConfirmed: z.boolean(),
  purchaseOrders: z.array(opsPO),
  bills: z.array(z.object({ id: z.string(), billNumber: z.string(), status: z.string() })),
  receipts: z.array(z.object({ lineNo: z.number(), ordered: z.number(), received: z.number() })),
  deliveries: z.array(opsDelivery),
  backorders: z.array(
    z.object({
      lineNo: z.number(),
      description: z.string(),
      qty: z.number(),
      supplierName: z.string(),
      date: z.string().optional(),
      owner: z.string(),
      followsIn: z.string().nullable(),
      late: z.boolean(),
    }),
  ),
  alerts: z.array(z.object({ at: z.string(), text: z.string() })),
}) satisfies z.ZodType<CaseOps>;

export const openMismatch = z.object({ c: check, i: z.number() });
