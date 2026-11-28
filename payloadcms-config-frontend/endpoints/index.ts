import type { ViewEndpoint } from "saastemlycrm-design-system/payload";
import type { FrontendConfig } from "../../lib/config.ts";
import { controlRoomEndpoints } from "./control-room.ts";
import { home } from "./home.ts";
import { serviceEndpoints } from "./service.ts";
import { visualsEndpoints } from "./visuals.ts";

export const endpoints: FrontendConfig<ViewEndpoint>[] = [
  home,
  ...controlRoomEndpoints,
  ...visualsEndpoints,
  ...serviceEndpoints,
];
