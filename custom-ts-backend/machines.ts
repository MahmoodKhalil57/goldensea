import { idOf, machineOf, moveHook, type MoveContext } from "saastemlycrm-design-system/payload";
import { approval } from "../state-machines/approvals.ts";
import { caseStage } from "../state-machines/cases.ts";
import { purchaseOrder } from "../state-machines/purchase-orders.ts";
import { supplierBill } from "../state-machines/supplier-bills.ts";
import { supplierRfq } from "../state-machines/supplier-rfqs.ts";

const approvers = ({ doc }: MoveContext) =>
  new Set(
    ((doc.decisions as { user?: unknown; decision?: string }[] | undefined) ?? [])
      .filter((d) => d.decision === "Approve")
      .map((d) => idOf(d.user)),
  );

export const caseFlow = machineOf(caseStage, {});
export const approvalFlow = machineOf(approval, {
  oneApprovalNeeded: ({ doc }) => !doc.twoPerson,
  anotherApprover: (context) => approvers(context).size >= 2,
});
export const supplierRfqFlow = machineOf(supplierRfq, {});
export const purchaseOrderFlow = machineOf(purchaseOrder, {});
export const supplierBillFlow = machineOf(supplierBill, {});

export const caseStageMove = moveHook(caseFlow, "stage");
export const approvalStatusMove = moveHook(approvalFlow, "status");
export const supplierRfqStatusMove = moveHook(supplierRfqFlow, "status");
export const purchaseOrderStatusMove = moveHook(purchaseOrderFlow, "status");
export const supplierBillStatusMove = moveHook(supplierBillFlow, "status");
