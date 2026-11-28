import type { FrontendConfig } from "../../lib/config.ts";
import type { ViewEndpoint } from "saastemlycrm-design-system/payload";

export const home: FrontendConfig<ViewEndpoint> = {
  path: "/home",
  method: "get",
  handler: "#frontend.endpoints.home.home",
};
