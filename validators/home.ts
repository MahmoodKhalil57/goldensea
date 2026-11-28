import { z } from "zod";
import type {
  Home,
  HomeAgendaItem,
  HomeChart,
  HomeDelta,
  HomeItem,
  HomeTile,
  HomeTone,
  HomeUnit,
  HomeWidget,
} from "../custom-ts-frontend/endpoints/home.ts";

export const homeTone = z.enum(["error", "warning", "info", "success", "neutral"]) satisfies z.ZodType<HomeTone>;

export const homeUnit = z.enum(["count", "days", "minutes", "usd-k", "egp-k", "pct"]) satisfies z.ZodType<HomeUnit>;

export const homeDelta = z.object({
  text: z.string(),
  dir: z.enum(["up", "down", "flat"]),
  good: z.boolean().optional(),
}) satisfies z.ZodType<HomeDelta>;

export const homeTile = z.object({
  main: z.boolean().optional(),
  key: z.string(),
  label: z.string(),
  value: z.string(),
  note: z.string().optional(),
  tone: homeTone.optional(),
  href: z.string().optional(),
  trend: z.object({ labels: z.array(z.string()), values: z.array(z.number()), unit: homeUnit }).optional(),
  delta: homeDelta.optional(),
}) satisfies z.ZodType<HomeTile>;

export const homeAgendaItem = z.object({
  lead: z.string(),
  title: z.string(),
  sub: z.string(),
  href: z.string().optional(),
  late: z.boolean(),
}) satisfies z.ZodType<HomeAgendaItem>;

export const homeChart = z.object({
  title: z.string(),
  sub: z.string(),
  kind: z.enum(["bars", "line"]),
  unit: homeUnit,
  labels: z.array(z.string()),
  series: z.array(z.object({ name: z.string(), values: z.array(z.number()) })),
  target: z.number().optional(),
  targetLabel: z.string().optional(),
  highlightLast: z.boolean().optional(),
}) satisfies z.ZodType<HomeChart>;

export const homeItem = z.object({
  tone: homeTone,
  title: z.string(),
  sub: z.string(),
  href: z.string().optional(),
}) satisfies z.ZodType<HomeItem>;

export const homeWidget = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("tiles"), id: z.string(), tiles: z.array(homeTile) }),
  z.object({ kind: z.literal("charts"), id: z.string(), charts: z.array(homeChart) }),
  z.object({
    kind: z.literal("briefing"),
    id: z.string(),
    title: z.string(),
    sub: z.string(),
    items: z.array(homeItem),
    empty: z.string(),
  }),
  z.object({
    kind: z.literal("agenda"),
    id: z.string(),
    title: z.string(),
    sub: z.string(),
    items: z.array(homeAgendaItem),
    empty: z.string(),
  }),
]) satisfies z.ZodType<HomeWidget>;

export const home = z.object({
  role: z.string(),
  eyebrow: z.string(),
  greeting: z.string(),
  subtitle: z.string(),
  actions: z.array(z.object({ label: z.string(), href: z.string(), primary: z.boolean().optional() })),
  widgets: z.array(homeWidget),
}) satisfies z.ZodType<Home>;

export const unread = z.object({ docs: z.array(z.record(z.string(), z.unknown())) });
