import { helper, figures } from "saastemlycrm-design-system/contracts";
import * as fmt from "../../transformers/views/service.ts";
import queriesServiceJson from "../../payloadcms-config-frontend/queries/service.json";

const usage = queriesServiceJson.usage;

export const measured = helper(() => figures({ data: usage, labels: fmt.MEASURED, format: fmt.measured }));
