import { machineBlock } from "saastemlycrm-design-system/contracts";
import { value } from "../../lib/values.ts";
import { labelled } from "../../lib/collections.ts";

const approval = value("business-sm/approvals.json", "approval");
const caseStage = value("business-sm/cases.json", "caseStage");
const purchaseOrder = value("business-sm/purchase-orders.json", "purchaseOrder");
const supplierBill = value("business-sm/supplier-bills.json", "supplierBill");
const supplierRfq = value("business-sm/supplier-rfqs.json", "supplierRfq");
const STAGE_AR = value("payloadcms-config-backend/collections/cases.json", "STAGE_AR");
const APPROVAL_STATUS_AR = value("payloadcms-config-backend/collections/fulfilment.json", "APPROVAL_STATUS_AR");
const BILL_STATUS_AR = value("payloadcms-config-backend/collections/fulfilment.json", "BILL_STATUS_AR");
const PO_STATUS_AR = value("payloadcms-config-backend/collections/fulfilment.json", "PO_STATUS_AR");
const SUPPLIER_RFQ_STATUS_OPTIONS = value(
  "payloadcms-config-backend/collections/shared.json",
  "SUPPLIER_RFQ_STATUS_OPTIONS",
);

export const caseMachine = () => machineBlock(caseStage, { names: labelled(STAGE_AR) });

export const approvalMachine = () => machineBlock(approval, { names: labelled(APPROVAL_STATUS_AR) });

export const supplierRfqMachine = () => machineBlock(supplierRfq, { names: SUPPLIER_RFQ_STATUS_OPTIONS });

export const purchaseOrderMachine = () => machineBlock(purchaseOrder, { names: labelled(PO_STATUS_AR) });

export const supplierBillMachine = () => machineBlock(supplierBill, { names: labelled(BILL_STATUS_AR) });
