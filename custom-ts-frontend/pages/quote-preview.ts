import * as fmt from "../../transformers/views/commercial.ts";
import type { QuoteView } from "../../custom-ts-backend/endpoints/commercial.ts";

export const noPortal = (v: QuoteView) => !v.can.portalCheck && !fmt.portalRows(v).length;
