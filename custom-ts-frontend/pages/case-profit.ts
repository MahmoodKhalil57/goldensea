import type { CaseProfit } from "../../custom-ts-backend/endpoints/profit.ts";

export const notCosted = (p: CaseProfit) => !p.costed;
