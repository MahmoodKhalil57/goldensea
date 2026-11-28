import * as fmt from "../../transformers/views/home.ts";
import { helper, type WidgetScope } from "saastemlycrm-design-system/contracts";
import type { Home, HomeChart } from "../endpoints/home.ts";
import { m } from "#i18n/messages.js";
import queriesHomeJson from "../../payloadcms-config-frontend/queries/home.json";

const home = queriesHomeJson.home;

export const chartRow = helper((from: number, end?: number) => {
  const tiles = (s: WidgetScope) => Math.min(end ?? Infinity, fmt.homeChartCount(s)) - from;
  return {
    size: "m" as const,
    skeleton: "chart" as const,
    data: home,
    tiles,
    visible: (s: WidgetScope) => tiles(s) > 0,
    empty: { heading: m.page_home_no_chart() },
    items: (h: Home) => fmt.homeCharts(h).slice(from, end),
    key: (c: HomeChart) => c.title,
    title: (c: HomeChart) => c.title,
    subhead: (c: HomeChart) => c.sub,
    format: fmt.homeChart,
  };
});

export const noAgenda = (h: Home) => !fmt.homePart(h, "agenda");

export const noBriefing = (h: Home) => !fmt.homePart(h, "briefing");
