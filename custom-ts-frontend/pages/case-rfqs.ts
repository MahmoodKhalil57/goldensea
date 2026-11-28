import * as fmt from "../../transformers/views/sourcing.ts";
import type { WidgetHead } from "saastemlycrm-design-system/contracts";
import { replyActions } from "../actions/sourcing.ts";
import type { CaseRfqRow, CaseRfqsPayload, RfqDraft } from "../../custom-ts-backend/endpoints/sourcing.ts";

export const reviewHead = (): WidgetHead => ({ countTone: "warning" });

export const replyHead = (): WidgetHead => ({ actions: replyActions() });

export const newSuppliers = (d: CaseRfqsPayload) => d.newSuppliers;

export const newSupplierKey = (s: fmt.NewSupplier) => s.id;

export const newSupplierTitle = (s: fmt.NewSupplier) => s.name;

export const noArrivals = (d: CaseRfqsPayload) => !d.arrivals.length;

export const chasedRfqs = (d: CaseRfqsPayload) => d.rfqs.filter(fmt.chased);

export const reminderKey = (r: CaseRfqRow) => `${r.id}-reminders`;

export const reminderTitle = (r: CaseRfqRow) => `${r.supplier.name} · ${r.reference}`;

export const noDrafts = (d: CaseRfqsPayload) => !d.plan?.drafts.length;

export const drafts = (d: CaseRfqsPayload) => d.plan?.drafts ?? [];

export const draftKey = (r: RfqDraft) => `${r.reference}-preview`;

export const draftTitle = (r: RfqDraft) => `${r.supplierName} · ${r.reference}`;
