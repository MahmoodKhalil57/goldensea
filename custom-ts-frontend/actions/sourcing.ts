import { helper } from "saastemlycrm-design-system/contracts";
import type { Action } from "saastemlycrm-design-system/contracts";
import { m } from "#i18n/messages.js";
import { IS_MOCK } from "saastemlycrm-design-system/env";

export const simulateReplies: Action = {
  label: m.action_rfqs_simulate(),
  icon: "sync",
  main: true,
  call: { path: "/case-rfqs/$doc.id/simulate-replies" },
  done: m.action_rfqs_simulated(),
};

export const replyActions = helper(function replyActions(): Action[] {
  if (IS_MOCK) {
    return [simulateReplies];
  } else {
    return [];
  }
});
