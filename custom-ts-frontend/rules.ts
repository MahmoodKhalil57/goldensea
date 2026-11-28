import cases from "../payloadcms-config-backend/collections/cases.json";
import commercial from "../payloadcms-config-backend/collections/commercial.json";
import { scalar } from "../lib/collections.ts";
import type { LineBucket } from "../validators/shared.ts";

const LINE_BUCKET = cases.LINE_BUCKET as Record<string, LineBucket>;

export const bucketOf = (status: unknown): LineBucket => LINE_BUCKET[scalar(status) || "Not sourced"] ?? "noOffer";

export const pendingApproval = (a: Record<string, unknown>) =>
  !commercial.FINAL_APPROVAL.includes(typeof a.status === "string" && a.status ? a.status : "Pending");
