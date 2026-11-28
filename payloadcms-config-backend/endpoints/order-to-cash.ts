import type { Config } from "../../lib/config.ts";
import type { Endpoint } from "payload";

export const orderToCashEndpoints: Config<Endpoint[]> = [
  {
    path: "/case-order/:id/po-check",
    method: "post",
    handler: "#backend.endpoints.order-to-cash.orderToCashCaseOrderIdPoCheck",
  },
  {
    path: "/case-order/:id/confirm-order",
    method: "post",
    handler: "#backend.endpoints.order-to-cash.orderToCashCaseOrderIdConfirmOrder",
  },
  {
    path: "/case-order/:id/ask-approval",
    method: "post",
    handler: "#backend.endpoints.order-to-cash.orderToCashCaseOrderIdAskApproval",
  },
  {
    path: "/case-order/book-bill",
    method: "post",
    handler: "#backend.endpoints.order-to-cash.orderToCashCaseOrderBookBill",
  },

  {
    path: "/case-delivery/:id/eta",
    method: "post",
    handler: "#backend.endpoints.order-to-cash.orderToCashCaseDeliveryIdEta",
  },
  {
    path: "/case-delivery/:id/invoice",
    method: "post",
    handler: "#backend.endpoints.order-to-cash.orderToCashCaseDeliveryIdInvoice",
  },
];
