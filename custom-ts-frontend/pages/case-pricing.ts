import type { Pricing } from "../../custom-ts-backend/endpoints/commercial.ts";

export const notPriced = (P: Pricing) => !P.totals.landedEGP;
