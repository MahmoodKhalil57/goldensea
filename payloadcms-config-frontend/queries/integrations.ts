import { query } from "saastemlycrm-design-system/contracts";
import type { IntegrationsView } from "../../custom-ts-backend/endpoints/platform.ts";
import type { IntegrationsGlobal } from "../../transformers/views/integrations.ts";

export const integrations = query.endpoint<IntegrationsView>("/integrations/status");

export const integrationsGlobal = query.global<IntegrationsGlobal>("integrations", { depth: 0 });
