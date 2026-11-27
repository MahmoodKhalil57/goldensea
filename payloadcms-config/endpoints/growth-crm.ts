import type { Config } from "../../lib/config.ts";
import type { Endpoint } from "payload";

export const growthEndpoints: Config<Endpoint[]> = [
  {
    path: "/growth",
    method: "get",
    handler: "#endpoints.growth-crm.growthGrowth",
  },
  {
    path: "/growth/:id/outcome",
    method: "post",
    handler: "#endpoints.growth-crm.growthIdOutcome",
  },
];
