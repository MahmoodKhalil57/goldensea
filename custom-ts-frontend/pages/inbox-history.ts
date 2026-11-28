import type { HistoryPayload } from "../../custom-ts-backend/endpoints/sourcing.ts";

export const notOrganised = (d: HistoryPayload) => !d.organised;
