import { query } from "saastemlycrm-design-system/contracts";
import type { UsageView } from "../../custom-ts-frontend/endpoints/service.ts";

export const usage = query.endpoint<UsageView>("/usage");
