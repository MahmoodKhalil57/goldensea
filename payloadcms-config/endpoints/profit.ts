import type { Config } from "../../lib/config.ts";
import type { Endpoint } from "payload";

export const profitEndpoints: Config<Endpoint[]> = [
  {
    path: "/case-profit/:id",
    method: "get",
    handler: "#endpoints.profit.profitCaseProfitId",
  },
  {
    path: "/case-profit/:id/actuals",
    method: "post",
    handler: "#endpoints.profit.profitCaseProfitIdActuals",
  },
  {
    path: "/case-profit/:id/receipt",
    method: "post",
    handler: "#endpoints.profit.profitCaseProfitIdReceipt",
  },
  {
    path: "/case-profit/:id/claims/:ref",
    method: "post",
    handler: "#endpoints.profit.profitCaseProfitIdClaimsRef",
  },
  {
    path: "/case-profit/:id/close",
    method: "post",
    handler: "#endpoints.profit.profitCaseProfitIdClose",
  },
];
