import * as fmt from "../../transformers/views/order-to-cash.ts";
import type { WidgetScope } from "saastemlycrm-design-system/contracts";
import type { CaseOps, OpsPO } from "../../custom-ts-backend/endpoints/order-to-cash.ts";
import { m } from "#i18n/messages.js";

export const orderFigureLabels = (s: WidgetScope) =>
  s.user.role === "sales" ? fmt.ORDER_FIGURES.slice(0, 3) : fmt.ORDER_FIGURES;

export const allOrdered = (d: CaseOps) => !fmt.unorderedLines(d).length;

export const amendmentKey = ({ i }: fmt.OpenMismatch) => `amendment-${i}`;

export const amendmentTitle = ({ c }: fmt.OpenMismatch) =>
  c.lineNo ? m.page_order_amendment_line({ line: c.lineNo }) : m.page_order_amendment_header();

export const noCustomerPo = (d: CaseOps) => !d.customerPo;

export const purchaseOrderKey = (p: OpsPO) => p.id;
