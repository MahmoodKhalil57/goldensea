import { defineMachine } from "saastemlycrm-design-system/contracts";
import { t } from "../lib/i18n.ts";

export const supplierBill = defineMachine({
  id: "supplier-bill",
  initial: "Received",
  description: t("state_machines_supplier_bill_description"),
  meta: {
    events: {
      match: t("state_machines_event_match"),
      holdBill: t("state_machines_event_holdBill"),
      cancel: t("state_machines_event_cancel"),
      approvePayment: t("state_machines_event_approvePayment"),
      pay: t("state_machines_event_pay"),
      release: t("state_machines_event_release"),
    },
  },
  states: {
    Received: {
      on: {
        match: "Matched",
        holdBill: "On hold",
        cancel: "Cancelled",
      },
    },
    Matched: {
      on: {
        holdBill: "On hold",
        approvePayment: "Approved for payment",
        pay: "Paid",
        release: "Received",
        cancel: "Cancelled",
      },
    },
    "On hold": {
      on: {
        match: "Matched",
        release: "Received",
        cancel: "Cancelled",
      },
    },
    "Approved for payment": {
      on: {
        pay: "Paid",
        holdBill: "On hold",
      },
    },
    Paid: { type: "final" },
    "Credit note": { type: "final" },
    Cancelled: { type: "final" },
  },
});
