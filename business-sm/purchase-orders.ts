import { defineMachine } from "saastemlycrm-design-system/contracts";
import { t } from "../lib/i18n.ts";

export const purchaseOrder = defineMachine({
  id: "purchase-order",
  initial: "Draft",
  description: t("state_machines_purchase_order_description"),
  meta: {
    events: {
      submit: t("state_machines_event_submit"),
      confirm: t("state_machines_event_confirm"),
      cancel: t("state_machines_event_cancel"),
      backToDraft: t("state_machines_event_backToDraft"),
      acknowledge: t("state_machines_event_acknowledge"),
      payDeposit: t("state_machines_event_payDeposit"),
      receivePart: t("state_machines_event_receivePart"),
      receive: t("state_machines_event_receive"),
      bill: t("state_machines_event_bill"),
      close: t("state_machines_event_close"),
    },
  },
  states: {
    Draft: {
      on: {
        submit: "Awaiting approval",
        confirm: "Confirmed",
        cancel: "Cancelled",
      },
    },
    "Awaiting approval": {
      on: {
        confirm: "Confirmed",
        backToDraft: "Draft",
        cancel: "Cancelled",
      },
    },
    Confirmed: {
      on: {
        acknowledge: "Acknowledged",
        payDeposit: "Deposit paid",
        receivePart: "Partially received",
        receive: "Received",
        cancel: "Cancelled",
      },
    },
    Acknowledged: {
      on: {
        payDeposit: "Deposit paid",
        receivePart: "Partially received",
        receive: "Received",
        cancel: "Cancelled",
      },
    },
    "Deposit paid": {
      on: {
        receivePart: "Partially received",
        receive: "Received",
      },
    },
    "Partially received": {
      on: {
        receive: "Received",
      },
    },
    Received: {
      on: {
        bill: "Billed",
        close: "Closed",
      },
    },
    Billed: {
      on: {
        close: "Closed",
      },
    },
    Closed: { type: "final" },
    Cancelled: { type: "final" },
  },
});
