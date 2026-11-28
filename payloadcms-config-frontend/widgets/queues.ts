import type { Widget } from "saastemlycrm-design-system/contracts";
import { BY_RISK, type Where } from "../queries/cases.ts";
import { m } from "#i18n/messages.js";

export const counts = (
  visible: Widget["visible"],
  collection: string,
  items: NonNullable<Widget["metrics"]>["items"],
): Widget => ({
  size: "s",
  width: 5,
  visible,
  metrics: { collection, items },
});

export const followUps = (visible: Widget["visible"], where: Where): Widget => ({
  title: m.page_home_follow_ups_title(),
  subhead: m.page_home_follow_ups_subhead(),
  size: "s",
  visible,
  records: {
    collection: "tasks",
    where,
    sort: "due",
    limit: 20,
    columns: ["title", "channel", "type", "stopCondition"],
    tags: ["when"],
    dot: "when",
    layout: "list",
    empty: m.page_home_no_follow_ups(),
    more: true,
  },
});

export const queue = (
  visible: Widget["visible"],
  title: string,
  subhead: string,
  where: Where,
  show: { owner?: boolean; value?: boolean },
): Widget => ({
  title,
  subhead,
  size: "l",
  visible,
  records: {
    collection: "cases",
    where,
    sort: BY_RISK,
    limit: 50,
    columns: [
      "caseId",
      "customer",
      "stage",
      "lineCount.ready",
      "deadline",
      "nextAction",
      ...(show.owner ? ["owner"] : []),
      ...(show.value ? ["value"] : []),
    ],
    supporting: {
      caseId: "flag",
      customer: "vesselPort",
      stage: "wait",
      "lineCount.ready": "lineNote",
      deadline: "due",
      nextAction: "blocker",
    },
    labels: {
      customer: m.page_home_customer_vessel(),
      "lineCount.ready": m.page_home_lines(),
      nextAction: m.page_home_next_blocker(),
    },
    empty: m.page_home_no_live_cases(),
    more: true,
  },
});
