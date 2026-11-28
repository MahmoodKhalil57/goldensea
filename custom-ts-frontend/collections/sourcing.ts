import type { Condition, CollectionConfig } from "payload";
import type { At } from "saastemlycrm-design-system/contracts";

export const intakeMessagesCondition: Condition = (data) => Boolean(data?.match?.candidates?.length);

export const intakeMessagesHistoryCondition: At<
  CollectionConfig,
  ["fields", number, { type: "group" }, "admin", "condition"]
> = (data) => data?.source === "History import";

export const supplierRfqsSupplierQuestionCondition: At<
  CollectionConfig,
  ["fields", number, { type: "textarea" }, "admin", "condition"]
> = (_, s) => s?.status === "Clarification needed";
