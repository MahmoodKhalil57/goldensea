import { defineMachine } from "saastemlycrm-design-system/contracts";
import { t } from "../lib/i18n.ts";

export const supplierRfq = defineMachine({
  id: "supplier-rfq",
  initial: "Draft",
  description: t("state_machines_supplier_rfq_description"),
  meta: {
    events: {
      send: t("state_machines_event_send"),
      remind: t("state_machines_event_remind"),
      escalate: t("state_machines_event_escalate"),
      giveUp: t("state_machines_event_giveUp"),
      reply: t("state_machines_event_reply"),
      partial: t("state_machines_event_partial"),
      clarify: t("state_machines_event_clarify"),
      decline: t("state_machines_event_decline"),
      revise: t("state_machines_event_revise"),
    },
  },
  states: {
    Draft: {
      on: {
        send: "Sent",
      },
    },
    Sent: {
      on: {
        remind: "Awaiting reply",
        escalate: "Escalated",
        giveUp: "No response",
        reply: "Replied",
        partial: "Partial reply",
        clarify: "Clarification needed",
        decline: "Declined",
      },
    },
    "Awaiting reply": {
      on: {
        escalate: "Escalated",
        giveUp: "No response",
        reply: "Replied",
        partial: "Partial reply",
        clarify: "Clarification needed",
        revise: "Revised offer received",
        decline: "Declined",
      },
    },
    Escalated: {
      on: {
        giveUp: "No response",
        reply: "Replied",
        partial: "Partial reply",
        clarify: "Clarification needed",
        decline: "Declined",
      },
    },
    "Partial reply": {
      on: {
        remind: "Awaiting reply",
        escalate: "Escalated",
        giveUp: "No response",
        reply: "Replied",
        clarify: "Clarification needed",
      },
    },
    "Clarification needed": {
      on: {
        remind: "Awaiting reply",
        escalate: "Escalated",
        giveUp: "No response",
        reply: "Replied",
        revise: "Revised offer received",
      },
    },
    "No response": {
      on: {
        reply: "Replied",
        decline: "Declined",
      },
    },
    Replied: {
      on: {
        revise: "Revised offer received",
        clarify: "Clarification needed",
      },
    },
    "Revised offer received": {
      on: {
        clarify: "Clarification needed",
      },
    },
    Declined: { type: "final" },
  },
});
