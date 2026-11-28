import { z } from "zod";
import type {
  BankChange,
  Cash,
  CashPayables,
  Decision,
  PaymentApproval,
  Receivable,
} from "../custom-ts-backend/endpoints/cash.ts";

export const receivable = z.object({
  id: z.string(),
  number: z.string(),
  case: z.string().nullable(),
  customer: z.string(),
  customerName: z.string(),
  currency: z.string(),
  balance: z.number(),
  dueDate: z.string(),
  daysOverdue: z.number(),
}) satisfies z.ZodType<Receivable>;

export const decision = z.object({
  user: z.string(),
  name: z.string(),
  decision: z.string(),
  reason: z.string().optional(),
  at: z.string().optional(),
}) satisfies z.ZodType<Decision>;

export const paymentApproval = z.object({
  id: z.string(),
  title: z.string(),
  type: z.string(),
  detail: z.string().optional(),
  status: z.string(),
  caseId: z.string().nullable(),
  case: z.string().nullable(),
  approvers: z.array(z.object({ id: z.string(), name: z.string() })),
  decisions: z.array(decision),
  po: z.object({ id: z.string(), number: z.string(), supplier: z.string(), currency: z.string() }).nullable(),
  amount: z.number(),
  kind: z.string(),
  canDecide: z.boolean(),
}) satisfies z.ZodType<PaymentApproval>;

export const bankChange = z.object({
  id: z.string(),
  title: z.string(),
  status: z.string(),
  supplierName: z.string(),
  applied: z.boolean(),
  decisions: z.array(decision),
  canDecide: z.boolean(),
  request: z
    .object({
      supplier: z.string(),
      current: z.string(),
      requested: z.object({ beneficiary: z.string(), bankName: z.string(), iban: z.string() }),
      requestedVia: z.string(),
      phoneOnFile: z.string(),
      phoneInRequest: z.string(),
    })
    .nullable(),
}) satisfies z.ZodType<BankChange>;

export const cash = z.object({
  receivables: z.array(receivable),
  weeks: z.array(z.string()),
  canSeePayables: z.boolean(),
  canFinance: z.boolean(),
  approvals: z.array(paymentApproval),
  bankChanges: z.array(bankChange),
  cashIn: z.array(z.number()),
  cashOut: z.array(z.number()),
  fixedWeeklyEgp: z.number().optional(),
}) satisfies z.ZodType<Cash>;

export const cashPayables = z.object({
  canFinance: z.boolean(),
  approvals: z.array(paymentApproval),
  bankChanges: z.array(bankChange),
}) satisfies z.ZodType<CashPayables>;
