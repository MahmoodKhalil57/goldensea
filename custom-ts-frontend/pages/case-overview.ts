import type { CaseOverview } from "../../custom-ts-backend/endpoints/platform.ts";

export const noLines = (d: unknown) => !(d as { lineCount?: unknown }).lineCount;

export const noHandover = (d: unknown) => !(d as { handoverNote?: string }).handoverNote;

export const nothingOrdered = ({ fulfilment: f }: CaseOverview) => !f.started;
