import { helper, widgets, type Widget } from "saastemlycrm-design-system/contracts";

export const share = helper((collection: string, by: string, title: string, sum?: string): Widget => ({
  title,
  size: "m",
  rows: 4,
  maxRows: 5,
  breakdown: { collection, by, as: "share", ...(sum ? { sum } : {}) },
}));
export const ring = helper((collection: string, by: string, title: string, sum?: string): Widget => ({
  title,
  size: "s",
  rows: 4,
  maxRows: 6,
  breakdown: { collection, by, as: "ring", ...(sum ? { sum } : {}) },
}));
export const treemap = helper((collection: string, by: string, title: string, sum: string): Widget => ({
  title,
  size: "m",
  rows: 5,
  maxRows: 6,
  breakdown: { collection, by, as: "treemap", sum, sort: "value" },
}));
export const byStatus = helper((collection: string, field: string, skip?: string[]): Widget => ({
  size: "m",
  rows: 2,
  counts: { collection, field, ...(skip ? { skip } : {}) },
}));
export const overTime = helper(
  (collection: string, by: string, title: string, bucket: "day" | "week" | "month"): Widget => ({
    title,
    size: "m",
    rows: 5,
    maxRows: 6,
    breakdown: { collection, by, bucket, chart: "bars" },
  }),
);

export const statusStrip = helper((collection: string, field: string) =>
  widgets({ widgets: [{ size: "s", counts: { collection, field } }] }),
);
