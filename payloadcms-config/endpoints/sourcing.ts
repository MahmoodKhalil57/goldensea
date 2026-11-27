import type { Config } from "../../lib/config.ts";
import type { Endpoint } from "payload";

export const MATCH_THRESHOLD = 0.85;

export const sourcingEndpoints: Config<Endpoint[]> = [
  {
    path: "/inbox",
    method: "get",
    handler: "#endpoints.sourcing.sourcingInbox",
  },
  {
    path: "/inbox/simulate",
    method: "post",
    handler: "#endpoints.sourcing.sourcingInboxSimulate",
  },
  {
    path: "/inbox/message",
    method: "get",
    handler: "#endpoints.sourcing.sourcingInboxMessage",
  },
  {
    path: "/inbox/:id/extract",
    method: "post",
    handler: "#endpoints.sourcing.sourcingInboxIdExtract",
  },
  {
    path: "/inbox/:id/match",
    method: "post",
    handler: "#endpoints.sourcing.sourcingInboxIdMatch",
  },
  {
    path: "/inbox/:id/create-case",
    method: "post",
    handler: "#endpoints.sourcing.sourcingInboxIdCreateCase",
  },
  {
    path: "/inbox/:id/review",
    method: "post",
    handler: "#endpoints.sourcing.sourcingInboxIdReview",
  },
  {
    path: "/inbox/:id/reopen",
    method: "post",
    handler: "#endpoints.sourcing.sourcingInboxIdReopen",
  },

  {
    path: "/inbox-history",
    method: "get",
    handler: "#endpoints.sourcing.sourcingInboxHistory",
  },
  {
    path: "/inbox-history/organise",
    method: "post",
    handler: "#endpoints.sourcing.sourcingInboxHistoryOrganise",
  },
  {
    path: "/inbox-history/review/:id",
    method: "post",
    handler: "#endpoints.sourcing.sourcingInboxHistoryReviewId",
  },
  {
    path: "/inbox-history/approve",
    method: "post",
    handler: "#endpoints.sourcing.sourcingInboxHistoryApprove",
  },

  {
    path: "/sourcing/cases/:id",
    method: "get",
    handler: "#endpoints.sourcing.sourcingCasesId",
  },
  {
    path: "/sourcing/cases/:id/plan",
    method: "post",
    handler: "#endpoints.sourcing.sourcingCasesIdPlan",
  },
  {
    path: "/sourcing/cases/:id/plan/remove",
    method: "post",
    handler: "#endpoints.sourcing.sourcingCasesIdPlanRemove",
  },
  {
    path: "/sourcing/cases/:id/plan/restore",
    method: "post",
    handler: "#endpoints.sourcing.sourcingCasesIdPlanRestore",
  },
  {
    path: "/sourcing/cases/:id/plan/discard",
    method: "post",
    handler: "#endpoints.sourcing.sourcingCasesIdPlanDiscard",
  },
  {
    path: "/sourcing/cases/:id/send",
    method: "post",
    handler: "#endpoints.sourcing.sourcingCasesIdSend",
  },
  {
    path: "/sourcing/cases/:id/simulate-replies",
    method: "post",
    handler: "#endpoints.sourcing.sourcingCasesIdSimulateReplies",
  },
  {
    path: "/case-rfqs/:id/simulate-replies",
    method: "post",
    handler: "#endpoints.sourcing.sourcingCaseRfqsIdSimulateReplies",
  },
  {
    path: "/sourcing/rfqs/:id/remind",
    method: "post",
    handler: "#endpoints.sourcing.sourcingRfqsIdRemind",
  },
];
