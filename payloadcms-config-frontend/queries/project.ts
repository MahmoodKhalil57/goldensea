import { query } from "saastemlycrm-design-system/contracts";
import type { ProjectView } from "../../custom-ts-backend/endpoints/platform.ts";

export const plan = query.endpoint<ProjectView>("/project");
