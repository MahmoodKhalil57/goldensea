import type { Routing } from "../../custom-ts-backend/endpoints/platform.ts";

export const notRouted = (r: Routing) => !r.routedTo;
