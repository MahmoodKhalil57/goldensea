import type { Config } from "../../lib/config.ts";
import type { Endpoint } from "payload";

export const operationsEndpoints: Config<Endpoint[]> = [
  { path: "/operations/case/:id", method: "get", handler: "#backend.endpoints.operations.caseOps" },
  { path: "/operations/po-check", method: "post", handler: "#backend.endpoints.operations.poCheck" },
  { path: "/operations/po-amend", method: "post", handler: "#backend.endpoints.operations.poAmend" },
  { path: "/operations/po-award", method: "post", handler: "#backend.endpoints.operations.poAward" },
  {
    path: "/operations/po-award-undo",
    method: "post",
    handler: "#backend.endpoints.operations.poAwardUndo",
  },
  {
    path: "/operations/confirm-order",
    method: "post",
    handler: "#backend.endpoints.operations.confirmOrder",
  },
  { path: "/operations/po-recheck", method: "post", handler: "#backend.endpoints.operations.poRecheck" },
  { path: "/operations/po-confirm", method: "post", handler: "#backend.endpoints.operations.poConfirm" },
  { path: "/operations/eta-change", method: "post", handler: "#backend.endpoints.operations.etaChange" },
  {
    path: "/operations/confirm-delivery",
    method: "post",
    handler: "#backend.endpoints.operations.confirmDelivery",
  },
  {
    path: "/operations/invoice-delivery",
    method: "post",
    handler: "#backend.endpoints.operations.invoiceDelivery",
  },
  { path: "/operations/einvoice", method: "post", handler: "#backend.endpoints.operations.eInvoice" },
  { path: "/operations/cash", method: "get", handler: "#backend.endpoints.operations.cash" },
  {
    path: "/operations/collection-draft",
    method: "post",
    handler: "#backend.endpoints.operations.collectionDraft",
  },
];
