import type { FrontendConfig } from "../../lib/config.ts";
import type { ViewEndpoint } from "saastemlycrm-design-system/payload";

export const controlRoomEndpoints: FrontendConfig<ViewEndpoint[]> = [
  {
    path: "/control-room",
    method: "get",
    handler: "#frontend.endpoints.control-room.controlRoomControlRoom",
  },
];
