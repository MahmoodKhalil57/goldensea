import type { Config } from "../../lib/config.ts";
import type { Endpoint } from "payload";
import { assistantEndpoints } from "./assistant.ts";
import { controlRoomEndpoints } from "./control-room.ts";
import { growthEndpoints } from "./growth-crm.ts";
import { profitEndpoints } from "./profit.ts";
import { visualsEndpoints } from "./visuals.ts";

export const insightsEndpoints: Config<Endpoint[]> = [
  ...profitEndpoints,
  ...controlRoomEndpoints,
  ...assistantEndpoints,
  ...growthEndpoints,
  ...visualsEndpoints,
];
