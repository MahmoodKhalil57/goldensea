import type { GlobalConfig } from "payload";
import { loggedIn } from "../../lib/collections.ts";
import type { At } from "saastemlycrm-design-system/contracts";

export const assistantAccessRead: At<GlobalConfig, ["access", "read"]> = loggedIn;
