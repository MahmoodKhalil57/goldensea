import type { Config } from "../../lib/config.ts";
import type { Endpoint } from "payload";

export const cashEndpoints: Config<Endpoint[]> = [
  { path: "/cash/payables", method: "get", handler: "#backend.endpoints.cash.cashPayables" },
  { path: "/cash/reminder", method: "post", handler: "#backend.endpoints.cash.cashReminder" },
  { path: "/cash/decide", method: "post", handler: "#backend.endpoints.cash.cashDecide" },
  { path: "/cash/apply-bank", method: "post", handler: "#backend.endpoints.cash.cashApplyBank" },
  { path: "/cash/record-payment", method: "post", handler: "#backend.endpoints.cash.cashRecordPayment" },
  { path: "/cash/request-approval", method: "post", handler: "#backend.endpoints.cash.cashRequestApproval" },
  { path: "/cash/match", method: "post", handler: "#backend.endpoints.cash.cashMatch" },
  {
    path: "/cash/einvoice",
    method: "post",
    handler: "#backend.endpoints.cash.cashEinvoice",
  },
  {
    path: "/cash/payment",
    method: "post",
    handler: "#backend.endpoints.cash.cashPayment",
  },
];
