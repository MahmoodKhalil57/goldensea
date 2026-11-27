import type { Config } from "../../lib/config.ts";
import type { Endpoint } from "payload";

export const quotationEndpoints: Config<Endpoint[]> = [
  {
    path: "/quote-preview/:id/send",
    method: "post",
    handler: "#endpoints.quotations.quotationQuotePreviewIdSend",
  },
  {
    path: "/quote-preview/:id/decision",
    method: "post",
    handler: "#endpoints.quotations.quotationQuotePreviewIdDecision",
  },
  {
    path: "/quote-preview/:id/revise",
    method: "post",
    handler: "#endpoints.quotations.quotationQuotePreviewIdRevise",
  },
];
