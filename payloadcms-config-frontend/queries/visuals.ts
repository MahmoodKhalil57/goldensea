import { query } from "saastemlycrm-design-system/contracts";
import type { Visuals } from "../../custom-ts-frontend/endpoints/visuals.ts";

export const visuals = query.endpoint<Visuals>("/visuals");
