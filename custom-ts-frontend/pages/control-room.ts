import * as shapes from "../../transformers/views/visuals.ts";
import type { WidgetScope } from "saastemlycrm-design-system/contracts";
import type { ControlRoom, CrChart, CrRanked } from "../endpoints/control-room.ts";
import type { Visuals } from "../endpoints/visuals.ts";

export const noAgeing = (d: ControlRoom) => !d.visuals.ageing.length;

export const trendTitle = (w: CrChart) => w.title;

export const trendSub = (w: CrChart) => w.sub;

export const rankedTitle = (r: CrRanked) => r.title;

export const rankedSub = (r: CrRanked) => r.sub;

export const hidesMoney = (scope: WidgetScope) => !shapes.seesMoney(scope);

export const noGp = (v: Visuals) => !v.gp.length;
