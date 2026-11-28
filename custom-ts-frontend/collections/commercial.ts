import type { Condition, CollectionConfig } from "payload";
import type { At } from "saastemlycrm-design-system/contracts";

export const quotationsSubmissionPortalCheckCondition: At<
  CollectionConfig,
  ["fields", number, { type: "group" }, "fields", number, { type: "array" }, "admin", "condition"]
> = (_, s) => s?.method === "Customer procurement portal";

export const approvalsCondition: Condition = (data) => Boolean(data?.payment);
