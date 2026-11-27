import type { Config } from "../../lib/config.ts";
import type { Endpoint } from "payload";

export const visualsEndpoints: Config<Endpoint[]> = [
  {
    path: "/visuals",
    method: "get",
    handler: "#endpoints.visuals.visualsVisuals",
  },
];
