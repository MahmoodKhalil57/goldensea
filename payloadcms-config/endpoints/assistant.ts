import type { Config } from "../../lib/config.ts";
import type { Endpoint } from "payload";

export const assistantEndpoints: Config<Endpoint[]> = [
  {
    path: "/briefing",
    method: "get",
    handler: "#endpoints.assistant.assistantBriefing",
  },
  {
    path: "/briefing/refresh",
    method: "post",
    handler: "#endpoints.assistant.assistantBriefingRefresh",
  },
  {
    path: "/ask",
    method: "post",
    handler: "#endpoints.assistant.assistantAsk",
  },
  {
    path: "/ask/suggestions",
    method: "get",
    handler: "#endpoints.assistant.assistantAskSuggestions",
  },
];
