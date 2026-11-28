import type { Config } from "../../lib/config.ts";
import type { Endpoint } from "payload";

export const profitEndpoints: Config<Endpoint[]> = [
  {
    path: "/case-profit/:id",
    method: "get",
    handler: "#backend.endpoints.profit.profitCaseProfitId",
  },
  {
    path: "/case-profit/:id/actuals",
    method: "post",
    handler: "#backend.endpoints.profit.profitCaseProfitIdActuals",
  },
  {
    path: "/case-profit/:id/receipt",
    method: "post",
    handler: "#backend.endpoints.profit.profitCaseProfitIdReceipt",
  },
  {
    path: "/case-profit/:id/claims/:ref",
    method: "post",
    handler: "#backend.endpoints.profit.profitCaseProfitIdClaimsRef",
  },
  {
    path: "/case-profit/:id/close",
    method: "post",
    handler: "#backend.endpoints.profit.profitCaseProfitIdClose",
  },
];
