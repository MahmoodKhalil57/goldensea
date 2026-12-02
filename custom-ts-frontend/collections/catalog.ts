import type { CollectionConfig } from "payload";
import type { At } from "saastemlycrm-design-system/contracts";

export const productsUnNumberCondition: At<
  CollectionConfig,
  [
    "fields",
    number,
    { type: "tabs" },
    "tabs",
    number,
    "fields",
    number,
    { type: "row" },
    "fields",
    number,
    { type: "text" },
    "admin",
    "condition",
  ]
> = (data) => data?.dangerousGoods === true;
