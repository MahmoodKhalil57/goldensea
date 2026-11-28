import type { CollectionConfig } from "payload";
import type { At } from "saastemlycrm-design-system/contracts";

export const purchaseOrders9Condition = () => false;

export const purchaseOrdersCondition = () => false;

export const supplierBillsCondition = () => false;

export const receiptsCondition = () => false;

export const deliveriesPlanTemperatureLogCondition: At<
  CollectionConfig,
  ["fields", number, { type: "group" }, "fields", number, { type: "array" }, "admin", "condition"]
> = (_, s) => Boolean(s?.coldChain);
