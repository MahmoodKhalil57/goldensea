import { defineMachine } from "saastemlycrm-design-system/contracts";
import { t } from "../lib/i18n.ts";

export const approval = defineMachine({
  id: "approval",
  initial: "Pending",
  description: t("state_machines_approval_description"),
  meta: {
    events: {
      approve: t("state_machines_event_approve"),
      reject: t("state_machines_event_reject"),
      withdraw: t("state_machines_event_withdraw"),
      withdrawSecond: t("state_machines_event_withdrawSecond"),
    },
    guards: {
      oneApprovalNeeded: t("state_machines_guard_oneApprovalNeeded"),
      anotherApprover: t("state_machines_guard_anotherApprover"),
    },
  },
  states: {
    Pending: {
      on: {
        approve: [{ target: "Approved", guard: "oneApprovalNeeded" }, "Approved 1 of 2"],
        reject: "Rejected",
      },
    },
    "Approved 1 of 2": {
      on: {
        approve: { target: "Approved", guard: "anotherApprover" },
        reject: "Rejected",
        withdraw: "Pending",
      },
    },
    Approved: {
      on: {
        withdraw: "Pending",
        withdrawSecond: "Approved 1 of 2",
      },
    },
    Rejected: {
      on: {
        withdraw: "Pending",
        withdrawSecond: "Approved 1 of 2",
      },
    },
  },
});
