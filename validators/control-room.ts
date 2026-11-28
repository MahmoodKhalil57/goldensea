import { z } from "zod";
import type { Briefing, BriefingItem } from "../custom-ts-backend/endpoints/assistant.ts";
import type {
  ControlRoom,
  CrChart,
  CrRanked,
  CrSection,
  CrTile,
  CrWidget,
  Period,
  Unit,
} from "../custom-ts-frontend/endpoints/control-room.ts";
import type { Source } from "../payloadcms-config-backend/endpoints/insights-shared.ts";

const source = z.object({ label: z.string(), href: z.string() }) satisfies z.ZodType<Source>;

export const unit = z.enum(["count", "days", "minutes", "usd-k", "egp-k", "pct"]) satisfies z.ZodType<Unit>;

export const period = z.enum(["4w", "12w", "6m"]) satisfies z.ZodType<Period>;

export const crTile = z.object({
  label: z.string(),
  value: z.string(),
  note: z.string(),
  tone: z.enum(["success", "warning", "error"]).optional(),
  href: z.string().optional(),
  trend: z.object({ labels: z.array(z.string()), values: z.array(z.number()), unit }).optional(),
  share: z.object({ value: z.number(), text: z.string() }).optional(),
}) satisfies z.ZodType<CrTile>;

export const crChart = z.object({
  kind: z.literal("chart"),
  title: z.string(),
  sub: z.string(),
  type: z.enum(["bars", "line"]),
  unit,
  labels: z.array(z.string()),
  series: z.array(z.object({ name: z.string(), values: z.array(z.number()) })),
  target: z.number().optional(),
  targetLabel: z.string().optional(),
  highlightLast: z.boolean().optional(),
  stacked: z.boolean().optional(),
  grain: z.enum(["week", "month"]).optional(),
  ranges: z.array(z.number()).optional(),
}) satisfies z.ZodType<CrChart>;

export const crRanked = z.object({
  kind: z.literal("ranked"),
  title: z.string(),
  sub: z.string(),
  unit,
  rows: z.array(
    z.object({ label: z.string(), value: z.number(), note: z.string().optional(), href: z.string().optional() }),
  ),
  minimum: z.number().optional(),
}) satisfies z.ZodType<CrRanked>;

export const crWidget = z.discriminatedUnion("kind", [crChart, crRanked]) satisfies z.ZodType<CrWidget>;

export const crSection = z.object({
  id: z.enum(["pipeline", "speed", "money", "delivery"]),
  title: z.string(),
  sub: z.string(),
  widgets: z.array(crWidget),
}) satisfies z.ZodType<CrSection>;

const labelled = z.object({ label: z.string(), value: z.number() });

export const controlRoom = z.object({
  period,
  money: z.boolean(),
  tiles: z.array(crTile),
  sections: z.array(crSection),
  visuals: z.object({
    funnel: z.array(labelled),
    lost: z.array(labelled),
    ageing: z.array(labelled),
    days: z.array(z.object({ date: z.string(), value: z.number() })),
  }),
}) satisfies z.ZodType<ControlRoom>;

export const briefingItem = z.object({
  tone: z.enum(["error", "warning", "info", "success", "neutral"]),
  text: z.string(),
  sources: z.array(source),
}) satisfies z.ZodType<BriefingItem>;

export const briefing = z.object({
  at: z.string(),
  greeting: z.string(),
  summary: z.string(),
  items: z.array(briefingItem),
  read: z.number(),
}) satisfies z.ZodType<Briefing>;
