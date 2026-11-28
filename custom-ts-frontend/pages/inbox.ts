import type { WidgetHead } from "saastemlycrm-design-system/contracts";
import { type Open, type OpenWithPeople, draft, nextStep } from "../../transformers/views/inbox.ts";

export const reviewHead = (d: unknown): WidgetHead => ({
  countTone: (d as { totalDocs?: number } | undefined)?.totalDocs ? "warning" : "success",
});

export const noNextStep = (o: OpenWithPeople) => !nextStep(o);

export const noDraft = ({ d }: Open) => !draft(d);

export const noDraftLines = ({ d }: Open) => !draft(d)?.lines.length;

export const nothingMissing = ({ d }: Open) => !draft(d)?.missing.length;
