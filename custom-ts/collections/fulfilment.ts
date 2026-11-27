import * as link from "../../payloadcms-config/links.ts";
import {
  PAYABLE_STAGES,
  type Doc,
  APPROVAL_STATUS_AR,
  QC_AR,
  BILL_STATUS_AR,
} from "../../payloadcms-config/collections/fulfilment.ts";
import {
  DAY,
  TODAY,
  computedHook,
  autoNumber,
  costVisible,
  fxRates,
  idOf,
  logActivity,
  related,
  ruleError,
  scalar,
} from "../../lib/collections.ts";
import type { CollectionConfig, PayloadRequest, TextFieldSingleValidation } from "payload";
import type { At } from "saastemlycrm-design-system/contracts";

export const arabic = (req: PayloadRequest | null | undefined) => req?.locale === "ar";

export const moneyText = (n: number, cur: string) => {
  const whole = cur === "EGP" || Math.abs(n) >= 100000;
  return `${cur} ${n.toLocaleString("en-US", { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: whole ? 0 : 2 })}`;
};

const DAY_FMT = {
  en: new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", timeZone: "UTC" }),
  ar: new Intl.DateTimeFormat("ar-EG-u-nu-latn", { day: "2-digit", month: "short", timeZone: "UTC" }),
};

export const dayText = (iso: unknown, locale?: string | null) =>
  typeof iso === "string" && iso && !Number.isNaN(new Date(iso).getTime())
    ? DAY_FMT[locale === "ar" ? "ar" : "en"].format(new Date(iso))
    : "—";

export function once<T>(req: PayloadRequest, key: string, load: () => Promise<T>): Promise<T> {
  const ctx = (req.context ??= {}) as Record<string, Promise<unknown> | undefined>;
  ctx[`once:${key}`] ??= load();
  return ctx[`once:${key}`] as Promise<T>;
}

export const findAll = async (req: PayloadRequest, collection: string, where?: Record<string, unknown>) =>
  (
    await req.payload.find({
      locale: req.locale,
      collection: collection as never,
      where: where as never,
      depth: 0,
      limit: 0,
    })
  ).docs as unknown as Doc[];

export const moneyOut = (req: PayloadRequest) =>
  once(req, "money-out", async () => {
    const [bills, payments, approvals] = await Promise.all([
      findAll(req, "supplier-bills"),
      findAll(req, "payments", { direction: { equals: "out" } }),
      findAll(req, "approvals"),
    ]);
    return { bills, payments, approvals };
  });

export const deliveriesOf = (req: PayloadRequest, caseId: string) =>
  once(req, `deliveries:${caseId}`, () => findAll(req, "deliveries", { case: { equals: caseId } }));

export const costsFor = (req: PayloadRequest) => !req.context?.seed && costVisible({ req });

export function backorderOf(r: Doc, deliveries: Doc[]) {
  if (!(num(r.shortfall) > 0)) return null;
  const sorted = [...deliveries].sort((a, b) => scalar(a.plannedAt).localeCompare(scalar(b.plannedAt)));
  const later = sorted.find(
    (d, i) =>
      i > 0 &&
      !/confirmed|Cancelled/.test(scalar(d.status)) &&
      ((d.lines as { lineNo?: number }[] | undefined) ?? []).some((l) => l.lineNo === r.lineNo),
  );
  const ready = scalar((later?.plan as Doc | undefined)?.readyAt) || scalar(later?.plannedAt);
  return {
    followsIn: later ? scalar(later.number) : null,
    late: Boolean(ready && r.backorderDate && scalar(r.backorderDate) > ready),
  };
}

export const uniqueBillNumber: TextFieldSingleValidation = async (value, { req, siblingData, id }) => {
  const supplier = idOf((siblingData as { supplier?: unknown } | undefined)?.supplier);
  if (!value || !supplier) return true;
  const { docs } = await req.payload.find({
    locale: req.locale,
    collection: "supplier-bills" as never,
    where: { and: [{ billNumber: { equals: value } }, { supplier: { equals: supplier } }] },
    depth: 0,
    limit: 2,
  });
  return docs.some((d) => String((d as { id: unknown }).id) !== String(id))
    ? arabic(req)
      ? "فاتورة مكررة: رقم فاتورة هذا المورّد مسجّل بالفعل."
      : "Duplicate bill: this supplier's bill number is already booked."
    : true;
};

export const purchaseOrdersAccessRead: At<CollectionConfig, ["access", "read"]> = ({ req }) => Boolean(req.user);

export const purchaseOrdersAccessCreate: At<CollectionConfig, ["access", "create"]> = ({ req }) => Boolean(req.user);

export const purchaseOrdersAccessUpdate: At<CollectionConfig, ["access", "update"]> = ({ req }) => Boolean(req.user);

export const purchaseOrdersBeforeValidate: At<CollectionConfig, ["hooks", "beforeValidate", number]> = autoNumber(
  "purchase-orders",
  "number",
  "P",
);

export const purchaseOrdersBeforeChange: At<CollectionConfig, ["hooks", "beforeChange", number]> = ({
  data,
  originalDoc,
  req,
}) => {
  const lines = (data.lines as { qty?: number; unitPrice?: number }[] | undefined) ?? [];
  data.total = Math.round(lines.reduce((s, l) => s + (Number(l.qty) || 0) * (Number(l.unitPrice) || 0), 0) * 100) / 100;
  if (data.status === "Confirmed" && originalDoc?.status !== "Confirmed") {
    if (!(originalDoc?.recheckDone || req.context?.seed))
      throw ruleError(
        arabic(req)
          ? "أعد التحقق من التوفر والتكلفة وسعر الصرف ومدة التوريد قبل التأكيد."
          : "Re-check availability, cost, FX and lead time before confirming.",
      );
    if (req.user?.role !== "management" && !req.context?.seed)
      throw ruleError(
        arabic(req) ? "أوامر الشراء من الموردين تعتمدها الإدارة." : "Supplier POs are approved by management.",
      );
  }
  return data;
};

export const purchaseOrdersLinesSummary = computedHook((po, req) =>
  ((po.lines as Doc[] | undefined) ?? [])
    .map(
      (l) =>
        `L${num(l.lineNo)} · ${num(l.qty)} × ${scalar(l.description)}${costVisible({ req }) && l.unitPrice != null ? ` · ${moneyText(num(l.unitPrice), scalar(po.currency))}` : ""}`,
    )
    .join("; "),
);

export const purchaseOrdersStatusNote = computedHook((po, req) => {
  const ar = arabic(req);
  const side = (po.supplierSide ?? {}) as Doc;
  const flagged = ((po.recheck as { ok?: boolean }[] | undefined) ?? []).some((x) => x.ok === false);
  return [
    side.acknowledgedAt ? `${ar ? "أقرّه المورّد" : "Acknowledged"} ${dayText(side.acknowledgedAt, req?.locale)}` : "",
    po.recheckDone
      ? ar
        ? `أُعيد التحقق${flagged ? " · رُصد تغيير" : ""}`
        : `Re-checked${flagged ? " · change flagged" : ""}`
      : "",
  ]
    .filter(Boolean)
    .join(" · ");
});

export const purchaseOrders9Condition = () => false;

export const purchaseOrdersDeposit = computedHook(async (po, req) => {
  if (!costsFor(req)) return null;
  const ar = arabic(req);
  const side = (po.supplierSide ?? {}) as Doc;
  const proforma = scalar(side.proforma);
  const depositPct = num(side.depositPct);
  if (!depositPct) return { text: proforma || (ar ? "بلا مقدّم" : "No deposit"), note: "", state: null, href: null };
  const { payments, approvals } = await moneyOut(req);
  const id = idOf(po.id);
  const number = scalar(po.number);
  const cur = scalar(po.currency);
  const paid = round2(payments.filter((p) => idOf(p.purchaseOrder) === id).reduce((s, p) => s + num(p.amount), 0));
  const ofCase = approvals.filter((a) => idOf(a.case) === idOf(po.case));
  const approval =
    ofCase.find((a) => /deposit|payment|PO/i.test(scalar(a.type)) && scalar(a.detail).includes(number)) ??
    ofCase.find((a) => idOf((a.subject as Doc | undefined)?.value) === id || scalar(a.title).includes(number));
  const due = side.balanceDue
    ? ar
      ? ` · الرصيد عند التسليم · ${dayText(side.balanceDue, "ar")}`
      : ` · Balance on delivery · ${dayText(side.balanceDue)}`
    : "";
  const status = scalar(approval?.status);
  return {
    text: `${depositPct}% · ${moneyText(round2((num(po.total) * depositPct) / 100), cur)}${proforma ? ` · ${proforma}` : ""}`,
    note: ar
      ? paid > 0
        ? `دُفع المقدّم ${moneyText(paid, cur)}${due}`
        : approval
          ? `اعتماد الدفع: ${APPROVAL_STATUS_AR[status] ?? status}${due}`
          : `يحتاج إلى اعتماد الدفع${due}`
      : paid > 0
        ? `Deposit paid ${moneyText(paid, cur)}${due}`
        : approval
          ? `Payment approval: ${status}${due}`
          : `Needs payment approval${due}`,
    state:
      paid > 0
        ? "Paid"
        : !approval
          ? "Needs approval"
          : status === "Approved"
            ? "Approved"
            : /rejected|returned/i.test(status)
              ? "Rejected"
              : "In approval",
    href: paid <= 0 && approval ? link.view("/cash") : null,
  };
});

export const purchaseOrdersCondition = () => false;

export const purchaseOrdersPayable = computedHook(async (po, req) => {
  if (!costsFor(req)) return null;
  const p = payableOf(po, await moneyOut(req));
  if (!p) return null;
  const ar = arabic(req);
  const fx = await fxRates(req);
  const [supplier, caseDoc] = await Promise.all([
    related(req, "suppliers", po.supplier),
    related(req, "cases", po.case),
  ]);
  const number = scalar(po.number);
  const caseId = scalar(caseDoc?.caseId);
  const next =
    p.stage === "Bill on hold"
      ? ar
        ? "بانتظار الاستلام / إشعار دائن"
        : "Waits for receipt / credit note"
      : p.paymentApproval || p.depositApproval
        ? ar
          ? "الاعتماد جارٍ"
          : "Approval in progress"
        : "";
  const billWord = ar ? "فاتورة" : "bill";
  const depositNote = !p.depositPct
    ? ""
    : ar
      ? `مقدّم ${p.depositPct}% ${moneyText(p.deposit, p.currency)}${p.paid ? " · مدفوع" : p.depositApproval ? ` · الاعتماد ${APPROVAL_STATUS_AR[p.depositApproval.status] ?? p.depositApproval.status}` : ""}`
      : `Deposit ${p.depositPct}% ${moneyText(p.deposit, p.currency)}${p.paid ? " · paid" : p.depositApproval ? ` · approval ${p.depositApproval.status}` : ""}`;
  const billStatus = p.bill ? (ar ? (BILL_STATUS_AR[p.bill.status] ?? p.bill.status) : p.bill.status) : "";
  return {
    stage: p.stage,
    currency: p.currency,
    total: p.total,
    paid: p.paid,
    balance: p.balance,
    balanceEgp: Math.round(p.balance * (fx[p.currency] ?? 1)),
    due: p.due,
    supplier: scalar(supplier?.name),
    ref: `${number}${caseId ? ` · ${caseId}` : ""}${p.bill ? ` · ${billWord} ${p.bill.number}` : ""}`,
    note: [p.bill?.holdReason ?? "", depositNote].filter(Boolean).join(" · "),
    next,
    requestable: !next,
    summary: ar
      ? `${scalar(supplier?.name)} · ${number} · الرصيد ${moneyText(p.balance, p.currency)} مستحق ${dayText(p.due, "ar")}${p.bill ? ` · فاتورة ${p.bill.number} ${billStatus}` : ""}`
      : `${scalar(supplier?.name)} · ${number} · balance ${moneyText(p.balance, p.currency)} due ${dayText(p.due)}${p.bill ? ` · bill ${p.bill.number} ${billStatus}` : ""}`,
  };
});

export const supplierBillsBeforeChange: At<CollectionConfig, ["hooks", "beforeChange", number]> = async ({
  data,
  req,
}) => {
  if (!data.case && data.purchaseOrder) {
    const po = await related(req, "purchase-orders", idOf(data.purchaseOrder));
    if (po?.case) data.case = idOf(po.case);
  }
  return data;
};

export const supplierBillsBeforeChange2: At<CollectionConfig, ["hooks", "beforeChange", number]> = ({ data }) => {
  const lines = (data.match as { ordered?: number; received?: number; billed?: number }[] | undefined) ?? [];
  const mismatch = lines.find((l) => Number(l.billed) > Number(l.received) || Number(l.received) > Number(l.ordered));
  if (!["Paid", "Cancelled", "Credit note"].includes(String(data.status))) {
    data.status = mismatch ? "On hold" : lines.length ? "Matched" : (data.status ?? "Received");
    data.holdReason = mismatch
      ? `Billed ${mismatch.billed}, received ${mismatch.received}, ordered ${mismatch.ordered}`
      : null;
  }
  return data;
};

export const supplierBillsMatchLines = computedHook((b) =>
  ((b.match as Doc[] | undefined) ?? [])
    .map((m) => `L${num(m.lineNo)}: ${num(m.ordered)} · ${num(m.received)} · ${num(m.billed)}`)
    .join("; "),
);

export const supplierBillsCondition = () => false;

export const supplierBillsSummary = computedHook(async (b, req) => {
  const po = await related(req, "purchase-orders", b.purchaseOrder);
  const amount = b.amount == null ? "" : ` · ${moneyText(num(b.amount), scalar(b.currency) || "EGP")}`;
  return `${scalar(b.billNumber)}${amount} · ${arabic(req) ? "أمر الشراء" : "PO"} ${scalar(po?.number) || "—"}`;
});

export const receiptsBeforeChange: At<CollectionConfig, ["hooks", "beforeChange", number]> = async ({ data }) => {
  data.label = `L${data.lineNo ?? "?"} · ${data.received ?? 0}/${data.ordered ?? 0}`;
  data.shortfall = Math.max(0, (Number(data.ordered) || 0) - (Number(data.received) || 0));
  return data;
};

export const receiptsAfterChange: At<CollectionConfig, ["hooks", "afterChange", number]> = async ({
  doc,
  req,
  operation,
}) => {
  if (operation === "create" && !req.context?.seed && (doc.shortfall > 0 || doc.qc !== "OK"))
    await logActivity(req, {
      case: idOf(doc.case),
      kind: "alert",
      text: {
        en: `Receipt ${doc.label}: ${doc.qc}${doc.shortfall ? ` — ${doc.shortfall} short` : ""}.`,
        ar: `إيصال الاستلام ${doc.label}: ${QC_AR[doc.qc] ?? doc.qc}${doc.shortfall ? ` — نقص ${doc.shortfall}` : ""}.`,
      },
    });
  return doc;
};

export const receiptsItem = computedHook(async (r, req) => {
  const po = await related(req, "purchase-orders", r.purchaseOrder);
  const line = ((po?.lines as Doc[] | undefined) ?? []).find((l) => l.lineNo === r.lineNo);
  return `L${num(r.lineNo)} · ${scalar(line?.description)}`;
});

export const receiptsFrom = computedHook(async (r, req) => {
  const po = await related(req, "purchase-orders", r.purchaseOrder);
  const supplier = await related(req, "suppliers", po?.supplier);
  return `${scalar(supplier?.name)} · ${scalar(po?.number)}`;
});

export const receiptsQuantity = computedHook(
  (r, req) => `${num(r.received)} ${arabic(req) ? "من" : "of"} ${num(r.ordered)}`,
);

export const receiptsCondition = () => false;

export const receiptsBackorder = computedHook(async (r, req) => {
  if (req.context?.seed) return null;
  const caseId = idOf(r.case);
  if (!caseId) return null;
  const b = backorderOf(r, await deliveriesOf(req, caseId));
  if (!b) return null;
  const caseDoc = await related(req, "cases", r.case);
  const owner = await related(req, "users", caseDoc?.owner);
  return {
    followsIn: b.followsIn ?? (arabic(req) ? "غير مخطط" : "Not planned"),
    owner: scalar(owner?.name) || idOf(caseDoc?.owner) || "",
    risk: b.late ? "Arrives after the drop is packed" : "In time for the drop",
  };
});

export const deliveriesBeforeValidate: At<CollectionConfig, ["hooks", "beforeValidate", number]> = autoNumber(
  "deliveries",
  "number",
  "DN-",
);

export const deliveriesBeforeChange: At<CollectionConfig, ["hooks", "beforeChange", number]> = ({ data, req }) => {
  if (data.status === "Delivered — confirmed" && !data.proof)
    throw ruleError(
      arabic(req)
        ? "أرفق إذن التسليم الموقّع أو صورة قبل تأكيد التسليم."
        : "Attach the signed delivery note or photo before confirming delivery.",
    );
  return data;
};

export const deliveriesPlanTemperatureLogCondition: At<
  CollectionConfig,
  ["fields", number, { type: "group" }, "fields", number, { type: "array" }, "admin", "condition"]
> = (_, s) => Boolean(s?.coldChain);

export function payableOf(
  po: Doc,
  { bills, payments, approvals }: { bills: Doc[]; payments: Doc[]; approvals: Doc[] },
) {
  if (["Draft", "Awaiting approval", "Cancelled", "Closed"].includes(scalar(po.status))) return null;
  const id = idOf(po.id);
  const number = scalar(po.number);
  const side = (po.supplierSide ?? {}) as Doc;
  const bill = bills.find((b) => idOf(b.purchaseOrder) === id && b.status !== "Cancelled");
  const out = payments.filter((p) => p.direction === "out");
  const paid = round2(
    out
      .filter((p) => idOf(p.purchaseOrder) === id || (bill ? idOf(p.bill) === idOf(bill.id) : false))
      .reduce((s, p) => s + num(p.amount), 0),
  );
  const total = num(bill?.amount ?? po.total);
  const balance = round2(Math.max(0, total - paid));
  if (!balance) return null;
  const depositPct = num(side.depositPct);
  const deposit = round2((num(po.total) * depositPct) / 100);
  const depositApproval = approvals.find((a) => /deposit/i.test(scalar(a.type)) && names(a, number));
  const recorded = new Set(out.map((p) => idOf(p.approval)).filter(Boolean));
  const paymentApproval = approvals.some(
    (a) =>
      PAYMENT_APPROVAL_TYPES.includes(scalar(a.type)) &&
      !(a.status === "Approved" && recorded.has(idOf(a.id))) &&
      a.status !== "Rejected" &&
      names(a, number),
  );
  const depositDue = deposit > 0 && paid < deposit;
  const due = depositDue
    ? TODAY.toISOString()
    : scalar(bill?.dueDate) || scalar(side.balanceDue) || new Date(TODAY.getTime() + 30 * DAY).toISOString();
  const stage: (typeof PAYABLE_STAGES)[number] = depositDue
    ? "Deposit to pay"
    : bill?.status === "On hold"
      ? "Bill on hold"
      : paid && side.balanceDue
        ? "Balance on delivery"
        : bill
          ? paid
            ? "Balance due"
            : "Bill matched"
          : "Awaiting bill";
  return {
    stage,
    currency: scalar(bill?.currency ?? po.currency) || "EGP",
    total,
    paid,
    balance,
    deposit,
    depositPct,
    toPay: depositDue ? deposit - paid : balance,
    due,
    bill: bill
      ? {
          id: scalar(bill.id),
          number: scalar(bill.billNumber),
          status: scalar(bill.status),
          holdReason: scalar(bill.holdReason) || null,
        }
      : null,
    depositApproval: depositApproval
      ? { id: scalar(depositApproval.id), status: scalar(depositApproval.status) }
      : null,
    paymentApproval,
  };
}

export const names = (a: Doc, number: string) =>
  Boolean(number) && (scalar(a.detail).includes(number) || scalar(a.title).includes(number));

export const PAYMENT_APPROVAL_TYPES = ["Supplier deposit (payment)", "Supplier payment"];

export const round2 = (n: number) => Math.round(n * 100) / 100;

export const num = (v: unknown) => (typeof v === "number" ? v : Number(v) || 0);
