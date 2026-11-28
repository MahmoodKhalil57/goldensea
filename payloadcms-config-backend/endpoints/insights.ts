import type { Config } from "../../lib/config.ts";
import type { Endpoint } from "payload";
import { assistantEndpoints } from "./assistant.ts";
import { growthEndpoints } from "./growth-crm.ts";
import { profitEndpoints } from "./profit.ts";

export const insightsEndpoints: Config<Endpoint[]> = [...profitEndpoints, ...assistantEndpoints, ...growthEndpoints];
