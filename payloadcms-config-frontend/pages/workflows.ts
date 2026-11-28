import { machine, machineBlock, widgets } from "saastemlycrm-design-system/contracts";
import { approval } from "../../state-machines/approvals.ts";
import { caseStage } from "../../state-machines/cases.ts";
import { purchaseOrder } from "../../state-machines/purchase-orders.ts";
import { supplierBill } from "../../state-machines/supplier-bills.ts";
import { supplierRfq } from "../../state-machines/supplier-rfqs.ts";
import { STAGE_AR } from "../../payloadcms-config-backend/collections/cases.ts";
import {
  APPROVAL_STATUS_AR,
  BILL_STATUS_AR,
  PO_STATUS_AR,
  labelled,
} from "../../payloadcms-config-backend/collections/fulfilment.ts";
import { SUPPLIER_RFQ_STATUS_OPTIONS } from "../../payloadcms-config-backend/collections/shared.ts";
import { m } from "#i18n/messages.js";

export const workflowsPage = widgets({
  header: {
    heading: m.page_workflows_heading(),
    subtitle: m.page_workflows_subtitle(),
  },
  widgets: [
    machine({
      title: m.page_workflows_cases(),
      size: "full",
      format: () => machineBlock(caseStage, { names: labelled(STAGE_AR) }),
    }),
    machine({
      title: m.page_workflows_approvals(),
      size: "full",
      format: () => machineBlock(approval, { names: labelled(APPROVAL_STATUS_AR) }),
    }),
    machine({
      title: m.page_workflows_supplier_rfqs(),
      size: "full",
      format: () => machineBlock(supplierRfq, { names: SUPPLIER_RFQ_STATUS_OPTIONS }),
    }),
    machine({
      title: m.page_workflows_purchase_orders(),
      size: "full",
      format: () => machineBlock(purchaseOrder, { names: labelled(PO_STATUS_AR) }),
    }),
    machine({
      title: m.page_workflows_supplier_bills(),
      size: "full",
      format: () => machineBlock(supplierBill, { names: labelled(BILL_STATUS_AR) }),
    }),
  ],
});
