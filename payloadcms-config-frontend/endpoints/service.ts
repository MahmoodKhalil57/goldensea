import type { FrontendConfig } from "../../lib/config.ts";
import type { ViewEndpoint } from "saastemlycrm-design-system/payload";

export const serviceEndpoints: FrontendConfig<ViewEndpoint[]> = [
  {
    path: "/usage",
    method: "get",
    handler: "#frontend.endpoints.service.serviceUsage",
  },
];
