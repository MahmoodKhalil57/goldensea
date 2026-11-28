import type { Config } from "../../lib/config.ts";
import type { Endpoint } from "payload";

export const commercialEndpoints: Config<Endpoint[]> = [
  {
    path: "/commercial/cases/:id/compare",
    method: "get",
    handler: "#backend.endpoints.commercial.commercialCasesIdCompare",
  },
  {
    path: "/commercial/cases/:id/split",
    method: "post",
    handler: "#backend.endpoints.commercial.commercialCasesIdSplit",
  },
  {
    path: "/commercial/cases/:id/select",
    method: "post",
    handler: "#backend.endpoints.commercial.commercialCasesIdSelect",
  },
  {
    path: "/commercial/cases/:id/select-undo",
    method: "post",
    handler: "#backend.endpoints.commercial.commercialCasesIdSelectUndo",
  },
  {
    path: "/commercial/cases/:id/accept",
    method: "post",
    handler: "#backend.endpoints.commercial.commercialCasesIdAccept",
  },
  {
    path: "/commercial/cases/:id/correction",
    method: "post",
    handler: "#backend.endpoints.commercial.commercialCasesIdCorrection",
  },
  {
    path: "/commercial/cases/:id/pricing",
    method: "get",
    handler: "#backend.endpoints.commercial.commercialCasesIdPricing",
  },
  {
    path: "/commercial/cases/:id/pricing",
    method: "post",
    handler: "#backend.endpoints.commercial.commercialCommercialCasesIdPricingHandler",
  },
  {
    path: "/commercial/cases/:id/request-approval",
    method: "post",
    handler: "#backend.endpoints.commercial.commercialCasesIdRequestApproval",
  },
  {
    path: "/commercial/quotations/:id",
    method: "get",
    handler: "#backend.endpoints.commercial.commercialQuotationsId",
  },
  {
    path: "/commercial/quotations/:id/:action",
    method: "post",
    handler: "#backend.endpoints.commercial.commercialQuotationsIdAction",
  },
  {
    path: "/commercial/approvals/:id/decide",
    method: "post",
    handler: "#backend.endpoints.commercial.commercialApprovalsIdDecide",
  },
  {
    path: "/commercial/approvals/:id/withdraw",
    method: "post",
    handler: "#backend.endpoints.commercial.commercialApprovalsIdWithdraw",
  },
];
