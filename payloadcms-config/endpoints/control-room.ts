import type { Config } from "../../lib/config.ts";
import type { Endpoint } from "payload";

export const controlRoomEndpoints: Config<Endpoint[]> = [
  {
    path: "/control-room",
    method: "get",
    handler: "#endpoints.control-room.controlRoomControlRoom",
  },
];
