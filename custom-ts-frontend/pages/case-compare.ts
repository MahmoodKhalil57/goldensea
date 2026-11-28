import * as fmt from "../../transformers/views/commercial.ts";
import type { CmpLine, CompareWithDrafts } from "../../custom-ts-backend/endpoints/commercial.ts";
import { m } from "#i18n/messages.js";

export const noLines = (c: CompareWithDrafts) => !c.lines.length;

export const lines = (c: CompareWithDrafts) => c.lines;

export const lineKey = (l: CmpLine) => `L${l.lineNo}`;

export const lineTitle = (l: CmpLine) => m.page_compare_line_title({ line: l.lineNo, description: l.description });

export const offeredLines = (c: CompareWithDrafts) => c.lines.filter((l) => fmt.currentOffers(l).length);

export const checkKey = (l: CmpLine) => `L${l.lineNo}-check`;

export const checkTitle = (l: CmpLine) => m.page_compare_check_title({ line: l.lineNo, description: l.description });

export const waitingLines = (c: CompareWithDrafts) => c.lines.filter((l) => l.others.length);

export const othersKey = (l: CmpLine) => `L${l.lineNo}-others`;

export const othersTitle = (l: CmpLine) => m.page_compare_others_title({ line: l.lineNo, description: l.description });

export const correctionKey = (x: fmt.Correction) => `${x.offer.id}-correction`;

export const correctionTitle = (x: fmt.Correction) =>
  m.page_compare_correction_title({ supplier: x.offer.supplier, version: x.offer.version });
