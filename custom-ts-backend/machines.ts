import { idOf, machineOf, moveHook, type MoveContext } from "saastemlycrm-design-system/payload";
import { value } from "../lib/values.ts";

const approval = value("business-sm/approvals.json", "approval");
const caseStage = value("business-sm/cases.json", "caseStage");
const purchaseOrder = value("business-sm/purchase-orders.json", "purchaseOrder");
const supplierBill = value("business-sm/supplier-bills.json", "supplierBill");
const supplierRfq = value("business-sm/supplier-rfqs.json", "supplierRfq");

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
