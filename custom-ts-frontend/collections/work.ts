import type { CollectionConfig } from "payload";
import type { At } from "saastemlycrm-design-system/contracts";

export const activitiesCondition = () => false;

export const tasksOutcomeCondition: At<
  CollectionConfig,
  ["fields", number, { type: "group" }, "admin", "condition"]
> = (data) => data?.status === "Done" || data?.status === "Skipped";
