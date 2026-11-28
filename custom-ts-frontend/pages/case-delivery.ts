import type { CaseOps } from "../../custom-ts-backend/endpoints/order-to-cash.ts";
import { nextDrop } from "../../transformers/views/order-to-cash.ts";

export const noDrops = (d: CaseOps) => !d.deliveries.length;

export const noDispatch = (d: CaseOps) => !nextDrop(d);

export const noInvoices = (d: unknown) =>
  !Object.values(d as Record<string, { totalDocs: number }>).some((x) => x.totalDocs);
