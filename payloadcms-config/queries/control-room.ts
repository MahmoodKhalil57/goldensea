import { query } from "saastemlycrm-design-system/contracts";
import type { Briefing } from "../../custom-ts/endpoints/assistant.ts";
import type { ControlRoom } from "../../custom-ts/endpoints/control-room.ts";

export const room = query.endpoint<ControlRoom>("/control-room", { period: "$param.period" });
export const briefing = query.endpoint<Briefing>("/briefing");
