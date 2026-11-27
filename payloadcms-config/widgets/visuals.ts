import { bullet, dial, month, treemap, type Widget } from "saastemlycrm-design-system/contracts";
import * as shapes from "../../transformers/views/visuals.ts";
import { visuals } from "../queries/visuals.ts";
import { m } from "#i18n/messages.js";

type Visible = Widget["visible"];

export const targets = (visible?: Visible) =>
  bullet({
    title: m.widget_targets(),
    size: "s",
    rows: 8,
    maxRows: 8,
    skeleton: "list",
    visible,
    data: visuals,
    format: shapes.targets,
  });

export const turnaround = (visible?: Visible) =>
  dial({
    title: m.widget_turnaround(),
    size: "s",
    rows: 4,
    maxRows: 5,
    skeleton: "stats",
    visible,
    data: visuals,
    format: shapes.turnaroundDial,
  });

export const calendar = (title: string) =>
  month({ title, size: "s", rows: 7, maxRows: 8, skeleton: "list", data: visuals, format: shapes.calendar });

export const receivables = (title: string) =>
  treemap({
    title,
    size: "m",
    rows: 6,
    maxRows: 7,
    skeleton: "chart",
    data: visuals,
    visible: shapes.seesMoney,
    empty: { when: (v) => !v.receivables.length, heading: m.widget_no_receivables() },
    format: shapes.receivablesMap,
  });
