import { figures } from "saastemlycrm-design-system/contracts";
import * as fmt from "../../transformers/views/service.ts";
import { usage } from "../queries/service.ts";

export const measured = () => figures({ data: usage, labels: fmt.MEASURED, format: fmt.measured });
