import type { CollectionConfig } from "payload";
import type { At } from "saastemlycrm-design-system/contracts";

export const invoicesCondition = () => false;

export const invoices7Condition = () => false;

export const invoices8Condition = () => false;

export const paymentsInvoiceCondition: At<
  CollectionConfig,
  ["fields", number, { type: "row" }, "fields", number, { type: "relationship" }, "admin", "condition"]
> = (_, s) => s?.direction === "in";

export const paymentsBillCondition: At<
  CollectionConfig,
  ["fields", number, { type: "row" }, "fields", number, { type: "relationship" }, "admin", "condition"]
> = (_, s) => s?.direction === "out";

export const paymentsPurchaseOrderCondition: At<
  CollectionConfig,
  ["fields", number, { type: "row" }, "fields", number, { type: "relationship" }, "admin", "condition"]
> = (_, s) => s?.direction === "out";

export const paymentsApprovalCondition: At<
  CollectionConfig,
  ["fields", number, { type: "relationship" }, "admin", "condition"]
> = (_, s) => s?.direction === "out";
