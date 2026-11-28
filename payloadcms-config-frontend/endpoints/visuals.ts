import type { FrontendConfig } from "../../lib/config.ts";
import type { ViewEndpoint } from "saastemlycrm-design-system/payload";

export const visualsEndpoints: FrontendConfig<ViewEndpoint[]> = [
  {
    path: "/visuals",
    method: "get",
    handler: "#frontend.endpoints.visuals.visualsVisuals",
  },
];
