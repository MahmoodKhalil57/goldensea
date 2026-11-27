import type { Config } from "../../lib/config.ts";
import type { Endpoint } from "payload";

export const serviceEndpoints: Config<Endpoint[]> = [
  {
    path: "/usage",
    method: "get",
    handler: "#endpoints.service.serviceUsage",
  },
];
