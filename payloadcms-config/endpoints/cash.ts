import type { Config } from "../../lib/config.ts";
import type { Endpoint } from "payload";

export const cashEndpoints: Config<Endpoint[]> = [
  { path: "/cash/payables", method: "get", handler: "#endpoints.cash.cashPayables" },
  { path: "/cash/reminder", method: "post", handler: "#endpoints.cash.cashReminder" },
  { path: "/cash/decide", method: "post", handler: "#endpoints.cash.cashDecide" },
  { path: "/cash/apply-bank", method: "post", handler: "#endpoints.cash.cashApplyBank" },
  { path: "/cash/record-payment", method: "post", handler: "#endpoints.cash.cashRecordPayment" },
  { path: "/cash/request-approval", method: "post", handler: "#endpoints.cash.cashRequestApproval" },
  { path: "/cash/match", method: "post", handler: "#endpoints.cash.cashMatch" },
  {
    path: "/cash/einvoice",
    method: "post",
    handler: "#endpoints.cash.cashEinvoice",
  },
  {
    path: "/cash/payment",
    method: "post",
    handler: "#endpoints.cash.cashPayment",
  },
];
