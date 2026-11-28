import { defineMachine } from "saastemlycrm-design-system/contracts";
import { t } from "../lib/i18n.ts";

export const caseStage = defineMachine({
  id: "case-stage",
  initial: "New",
  description: t("state_machines_case_stage_description"),
  meta: {
    events: {
      serviceCase: t("state_machines_event_serviceCase"),
      validate: t("state_machines_event_validate"),
      startSourcing: t("state_machines_event_startSourcing"),
      sendRfqs: t("state_machines_event_sendRfqs"),
      hold: t("state_machines_event_hold"),
      lose: t("state_machines_event_lose"),
      offersIn: t("state_machines_event_offersIn"),
      expire: t("state_machines_event_expire"),
      askCorrection: t("state_machines_event_askCorrection"),
      requestApproval: t("state_machines_event_requestApproval"),
      readPo: t("state_machines_event_readPo"),
      submitQuote: t("state_machines_event_submitQuote"),
      sendQuote: t("state_machines_event_sendQuote"),
      askRevision: t("state_machines_event_askRevision"),
      win: t("state_machines_event_win"),
      confirmOrder: t("state_machines_event_confirmOrder"),
      purchase: t("state_machines_event_purchase"),
      deliver: t("state_machines_event_deliver"),
      delivered: t("state_machines_event_delivered"),
      holdForVessel: t("state_machines_event_holdForVessel"),
      invoice: t("state_machines_event_invoice"),
      close: t("state_machines_event_close"),
      resume: t("state_machines_event_resume"),
    },
  },
  states: {
    New: {
      on: {
        serviceCase: "Customs clearance",
        validate: "Validating",
        startSourcing: "Sourcing",
        sendRfqs: "Awaiting supplier",
        hold: "On hold",
        lose: "Lost",
      },
    },
    Validating: {
      on: {
        startSourcing: "Sourcing",
        sendRfqs: "Awaiting supplier",
        hold: "On hold",
        lose: "Lost",
      },
    },
    Sourcing: {
      on: {
        sendRfqs: "Awaiting supplier",
        hold: "On hold",
        lose: "Lost",
      },
    },
    "Awaiting supplier": {
      on: {
        offersIn: "Comparing offers",
        hold: "On hold",
        lose: "Lost",
        expire: "Expired",
      },
    },
    "Comparing offers": {
      on: {
        askCorrection: "Awaiting corrected offer",
        requestApproval: "Awaiting management approval",
        sendRfqs: "Awaiting supplier",
        readPo: "Won — PO mismatch",
        hold: "On hold",
        lose: "Lost",
        expire: "Expired",
      },
    },
    "Awaiting corrected offer": {
      on: {
        offersIn: "Comparing offers",
        requestApproval: "Awaiting management approval",
        hold: "On hold",
        lose: "Lost",
      },
    },
    "Awaiting management approval": {
      on: {
        submitQuote: "Quotation submitted",
        sendQuote: "Awaiting customer decision",
        askRevision: "Revision requested",
        hold: "On hold",
        lose: "Lost",
      },
    },
    "Quotation submitted": {
      on: {
        sendQuote: "Awaiting customer decision",
        askRevision: "Revision requested",
        win: "Won — sales order confirmed",
        readPo: "Won — PO mismatch",
        lose: "Lost",
        expire: "Expired",
      },
    },
    "Awaiting customer decision": {
      on: {
        askRevision: "Revision requested",
        win: "Won — sales order confirmed",
        readPo: "Won — PO mismatch",
        lose: "Lost",
        expire: "Expired",
      },
    },
    "Revision requested": {
      on: {
        requestApproval: "Awaiting management approval",
        sendQuote: "Awaiting customer decision",
        offersIn: "Comparing offers",
        sendRfqs: "Awaiting supplier",
        lose: "Lost",
        expire: "Expired",
      },
    },
    "Won — PO mismatch": {
      on: {
        confirmOrder: "Won — sales order confirmed",
        hold: "On hold",
      },
    },
    "Won — sales order confirmed": {
      on: {
        readPo: "Won — PO mismatch",
        purchase: "Purchasing",
        deliver: "Delivering",
        delivered: "Delivered",
        holdForVessel: "Held for vessel",
      },
    },
    Purchasing: {
      on: {
        deliver: "Delivering",
        delivered: "Delivered",
        holdForVessel: "Held for vessel",
      },
    },
    "Held for vessel": {
      on: {
        deliver: "Delivering",
        delivered: "Delivered",
      },
    },
    Delivering: {
      on: {
        delivered: "Delivered",
        holdForVessel: "Held for vessel",
      },
    },
    Delivered: {
      on: {
        deliver: "Delivering",
        invoice: "Invoiced — partially paid",
        close: "Closed — settled",
      },
    },
    "Invoiced — partially paid": {
      on: {
        close: "Closed — settled",
      },
    },
    "Customs clearance": {
      on: {
        deliver: "Delivering",
        delivered: "Delivered",
        close: "Closed — settled",
      },
    },
    "On hold": {
      on: {
        resume: "Sourcing",
        lose: "Lost",
      },
    },
    "Closed — settled": { type: "final" },
    Lost: { type: "final" },
    Expired: { type: "final" },
  },
});
