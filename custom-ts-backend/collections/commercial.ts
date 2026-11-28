import type { CollectionConfig, PayloadRequest } from "payload";
import { computedHook, activeRate, type FxRate, idOf, logActivity, ruleError, scalar } from "../../lib/collections.ts";
import { t } from "../../lib/i18n.ts";
import { IS_MOCK, IS_TEMP_MOCK, NotConnectedError, TempMockError } from "saastemlycrm-design-system/env";
import { arabic } from "./fulfilment.ts";
import type { At } from "saastemlycrm-design-system/contracts";
import collectionsCommercialJson from "../../payloadcms-config-backend/collections/commercial.json";
import { value } from "../../lib/values.ts";

const FINAL_APPROVAL = collectionsCommercialJson.FINAL_APPROVAL;
const QUOTE_STATUS_AR = value("payloadcms-config-backend/collections/commercial.json", "QUOTE_STATUS_AR");
const APPROVAL_TYPES_AR = value("payloadcms-config-backend/collections/commercial.json", "APPROVAL_TYPES_AR");
const PO_STATUS_AR = value("payloadcms-config-backend/collections/fulfilment.json", "PO_STATUS_AR");
const APPROVAL_STATUS_AR = value("payloadcms-config-backend/collections/fulfilment.json", "APPROVAL_STATUS_AR");

export type Json = Record<string, unknown>;

export const num = (v: unknown, d = 0) => (typeof v === "number" && Number.isFinite(v) ? v : d);

export function minMarginOf(req: PayloadRequest): Promise<number> {
  const ctx = (req.context ??= {}) as { minMargin?: Promise<number> };
  ctx.minMargin ??= req.payload
    .findGlobal({ slug: "pricing-policy" as never, depth: 0 } as never)
    .then((p) => num((p as Json).minMarginPct, 15))
    .catch(() => 15);
  return ctx.minMargin;
}

const SHORT_DAY = {
  en: { locale: "en-GB" },
  ar: { locale: "ar-EG-u-nu-latn" },
};

const shortDay = (v: unknown, ar = false) =>
  scalar(v)
    ? new Date(scalar(v)).toLocaleDateString(SHORT_DAY[ar ? "ar" : "en"].locale, {
        day: "numeric",
        month: "short",
        timeZone: "UTC",
      })
    : "";

const egp = (n: number) => `EGP ${Math.round(n).toLocaleString("en-US")}`;

export const amount = (cur: unknown, n: number) =>
  `${scalar(cur)} ${n.toLocaleString("en-US", { maximumFractionDigits: 2 })}`.trim();

const ROLE_LABEL: Record<string, { en: string; ar: string }> = {
  management: t("collections_commercial_role_label_management"),
  "finance-director": t("collections_commercial_role_label_finance_director"),
  "supply-chain": t("collections_commercial_role_label_supply_chain"),
  sales: t("collections_commercial_role_label_sales"),
  operations: t("collections_commercial_role_label_operations"),
  "office-admin": t("collections_commercial_role_label_office_admin"),
};

const all = async (req: PayloadRequest, collection: string, where?: Json): Promise<Json[]> =>
  (
    await req.payload.find({
      locale: req.locale,
      collection: collection as never,
      where: where as never,
      limit: 0,
      depth: 0,
    } as never)
  ).docs as unknown as Json[];

const one = (req: PayloadRequest, collection: string, id: string) =>
  req.payload
    .findByID({ collection: collection as never, id, depth: 0 } as never)
    .catch(() => null) as Promise<Json | null>;

export const global = (req: PayloadRequest, slug: string) =>
  req.payload
    .findGlobal({ locale: req.locale, slug: slug as never, depth: 0 } as never)
    .catch(() => ({})) as Promise<Json>;

function shared(req: PayloadRequest) {
  const ctx = (req.context ??= {}) as {
    approvalRefs?: Promise<{ users: Map<string, Json>; rules: Json[]; minMargin: number }>;
  };
  ctx.approvalRefs ??= (async () => {
    const [users, rules, policy] = await Promise.all([
      all(req, "users"),
      global(req, "approval-rules"),
      global(req, "pricing-policy"),
    ]);
    return {
      users: new Map(users.map((u) => [scalar(u.id), u])),
      rules: (rules.rules as Json[] | undefined) ?? [],
      minMargin: num(policy.minMarginPct, 15),
    };
  })();
  return ctx.approvalRefs;
}

const quotationSubject = (a: Json | undefined) =>
  (a?.subject as { relationTo?: string } | undefined)?.relationTo === "quotations";

export const hiddenFromSales = ({ req, doc }: { req: PayloadRequest; doc?: Json }) =>
  (req.user as { role?: string } | null | undefined)?.role !== "sales" || (doc !== undefined && !quotationSubject(doc));

async function quotationOf(req: PayloadRequest, a: Json): Promise<Json | null> {
  if (!/quotation|discount/i.test(scalar(a.type)) && !quotationSubject(a)) return null;
  const subject = idOf((a.subject as { value?: unknown } | undefined)?.value);
  const caseId = idOf(a.case);
  const quotes = caseId ? await all(req, "quotations", { case: { equals: caseId } }) : [];
  return (
    quotes.find((x) => x.id === subject) ??
    quotes.filter((x) => x.status === "Awaiting approval").sort((x, y) => num(y.version) - num(x.version))[0] ??
    null
  );
}

async function purchaseOrderOf(req: PayloadRequest, a: Json): Promise<Json | null> {
  if (!/deposit|payment/i.test(scalar(a.type))) return null;
  const caseId = idOf(a.case);
  const pos = await all(req, "purchase-orders", caseId ? { case: { equals: caseId } } : undefined);
  const text = `${scalar(a.title)} ${scalar(a.detail)}`;
  return pos.find((p) => scalar(p.number) && text.includes(scalar(p.number))) ?? (caseId ? (pos[0] ?? null) : null);
}

export interface ApprovalView {
  canDecide: boolean;
  progress: string;
  whoDecides: string;
  why: string;
  afterYou: string;
  evidence: string;
  quotation: string | null;
  payment: {
    po: string;
    purchaseOrder: string;
    supplier: string;
    currency: string;
    amount: number;
    amountText: string;
    kind: string;
    recorded: boolean;
    open: boolean;
    reference: string;
  } | null;
}

export async function approvalView(a: Json, req: PayloadRequest): Promise<ApprovalView> {
  const me = req.user as { id?: string; role?: string } | null | undefined;
  const ctx = (req.context ??= {}) as { approvalViews?: Map<string, Promise<ApprovalView>> };
  const key = [a.id, a.updatedAt, a.status, ((a.decisions as unknown[]) ?? []).length, me?.id, req.locale].join("|");
  ctx.approvalViews ??= new Map();
  let view = ctx.approvalViews.get(key);
  if (!view) {
    view = compute(a, req, me);
    ctx.approvalViews.set(key, view);
  }
  return view;
}

function outgoingBankReference(a: Json): string {
  if (IS_MOCK) {
    return `TRX-88${scalar(a.id).slice(-3)}`;
  } else {
    throw new NotConnectedError(
      "bank: the reference of the outgoing transfer that paid this approval, from the bank statement or feed",
    );
  }
}

async function compute(
  a: Json,
  req: PayloadRequest,
  me: { id?: string; role?: string } | null | undefined,
): Promise<ApprovalView> {
  const ar = arabic(req);
  const { users, rules, minMargin } = await shared(req);
  const name = (id: unknown) => scalar(users.get(idOf(id) ?? "")?.name) || scalar(idOf(id));
  const decisions = (a.decisions as { user?: unknown; decision?: string; at?: string; reason?: string }[]) ?? [];
  const listed = ((a.approvers as unknown[] | undefined) ?? []).map((x) => idOf(x) ?? "");
  const ids = listed.length
    ? listed
    : [...users.values()].filter((u) => u.role === "management").map((u) => scalar(u.id));
  const approvers = ids.map((id) => {
    const d = decisions.find((x) => idOf(x.user) === id);
    return { id, name: name(id), decision: d?.decision, at: d?.at };
  });
  const type = me?.role === "sales" && quotationSubject(a) ? "Customer quotation" : scalar(a.type);
  const status = scalar(a.status) || "Pending";
  const done = FINAL_APPROVAL.includes(status);
  const needed = a.twoPerson ? 2 : 1;
  const mine = approvers.find((x) => x.id === me?.id);
  const waiting = approvers.filter((x) => !x.decision);
  const decidedBy = approvers.filter((x) => x.decision);
  const or = ar ? " أو " : " or ";
  const waitingText = waiting.map((x) => (x.id === me?.id ? (ar ? "أنت" : "you") : x.name)).join(or);
  const decided = (d?: string) => (d === "Approve" ? (ar ? "اعتمد" : "approved") : ar ? "أعاد" : "returned");
  const progress = ar
    ? done
      ? `${APPROVAL_STATUS_AR[status] ?? status}: ${decidedBy.map((x) => x.name).join(" + ") || "—"}`
      : decidedBy.length
        ? `${decidedBy.map((x) => `${x.name} ${decided(x.decision)}`).join(" · ")} · بانتظار ${waitingText}`
        : `بانتظار ${waitingText}${needed > 1 ? " (شخصان)" : ""}`
    : done
      ? `${status} by ${decidedBy.map((x) => x.name).join(" + ") || "—"}`
      : decidedBy.length
        ? `${decidedBy.map((x) => `${x.name} ${decided(x.decision)}`).join(" · ")} · waiting for ${waitingText}`
        : `Waiting for ${waitingText}${needed > 1 ? ` (${needed} people)` : ""}`;
  const note = scalar(rules.find((r) => r.type === type)?.note);
  const canDecide = !done && Boolean(mine) && !mine?.decision;
  const role = ROLE_LABEL[scalar(me?.role)];
  const why = canDecide
    ? ""
    : ar
      ? done
        ? `تقرّر — ${progress}.`
        : mine?.decision
          ? `${mine.decision === "Approve" ? "اعتمدت" : "أعدت"} هذا الطلب في ${shortDay(mine.at, true)} · بانتظار ${waiting.map((x) => x.name).join(or)}.`
          : `لا يقرّر طلبات «${APPROVAL_TYPES_AR[type] ?? type}» إلا ${approvers.map((x) => x.name).join(" و")}${
              note ? ` (${note})` : ""
            }؛ أنت مسجّل الدخول بصفة ${role?.ar ?? scalar(me?.role)}.`
      : done
        ? `Decided — ${progress}.`
        : mine?.decision
          ? `You ${decided(mine.decision)} this on ${shortDay(mine.at)} · waiting for ${waiting.map((x) => x.name).join(or)}.`
          : `Only ${approvers.map((x) => x.name).join(" and ")} can decide ${type.toLowerCase()} approvals${
              note ? ` (${note.toLowerCase()})` : ""
            }; you are signed in as ${role?.en ?? scalar(me?.role)}.`;
  const approved = decisions.filter((d) => d.decision === "Approve").length;
  const others = approvers.filter((p) => !p.decision && p.id !== me?.id);
  const afterYou =
    a.twoPerson && needed - approved > 1
      ? ar
        ? `\nقاعدة الشخصين: بعدك يجب أن يعتمد ${others.map((p) => p.name).join(or)} أيضًا.`
        : `\nTwo-person rule: after you, ${others.map((p) => p.name).join(or)} must also approve.`
      : "";

  const evidence: [string, string][] = [];
  const say = (en: string, arText: string) => (ar ? arText : en);
  const sales = me?.role === "sales";
  const q = await quotationOf(req, a);
  if (q) {
    const internal = (q.internal as Json | undefined) ?? {};
    const qStatus = scalar(q.status);
    evidence.push([
      say("Quotation", "عرض السعر"),
      `${scalar(q.number)} · ${ar ? (QUOTE_STATUS_AR[qStatus] ?? qStatus) : qStatus}`,
    ]);
    evidence.push([say("Total (excl. VAT)", "الإجمالي (قبل الضريبة)"), amount(q.currency, num(q.totalExVat))]);
    const lineCount = ((q.lines as unknown[]) ?? []).length;
    evidence.push([
      say("Lines", "البنود"),
      ar
        ? `${lineCount} مسعّرة · صالح حتى ${shortDay(q.validUntil, true) || "—"}`
        : `${lineCount} priced · valid until ${shortDay(q.validUntil) || "—"}`,
    ]);
    if (sales) evidence.push([say("Margin", "هامش الربح"), say("Hidden for your role", "مخفي لدورك")]);
    else if (typeof internal.marginPct === "number")
      evidence.push([
        say("Margin", "هامش الربح"),
        ar
          ? `${internal.marginPct}% (الحد الأدنى للسياسة ${minMargin}%) · الربح ${egp(num(internal.grossProfitEGP))}`
          : `${internal.marginPct}% (policy minimum ${minMargin}%) · profit ${egp(num(internal.grossProfitEGP))}`,
      ]);
    if (internal.exceptions && !sales) evidence.push([say("Exceptions", "الاستثناءات"), scalar(internal.exceptions)]);
  } else if (type === "Exchange rate") {
    const rates = ((await global(req, "fx-rates")).rates as Json[] | undefined) ?? [];
    const proposed = rates.find((r) => r.status === "Awaiting approval");
    const active = activeRate(rates as FxRate[], scalar(proposed?.currency) || "USD") as Json | undefined;
    if (proposed && active) {
      const change = ((num(proposed.egpPerUnit) - num(active.egpPerUnit)) / num(active.egpPerUnit, 1)) * 100;
      evidence.push([
        say("Current", "الحالي"),
        `${scalar(active.currency)}/EGP ${num(active.egpPerUnit).toFixed(2)} ${say("since", "منذ")} ${shortDay(active.date, ar)}`,
      ]);
      evidence.push([
        say("Proposed", "المقترح"),
        `${scalar(proposed.currency)}/EGP ${num(proposed.egpPerUnit).toFixed(2)} (${change >= 0 ? "+" : ""}${change.toFixed(2)}%) · ${scalar(proposed.source)}`,
      ]);
    }
    const open = (await all(req, "quotations")).filter((x) =>
      ["Draft", "Awaiting approval", "Approved", "Submitted"].includes(scalar(x.status)),
    );
    evidence.push(
      ar
        ? ["عروض الأسعار المفتوحة المُعاد فحصها", `${open.length} (أسعار USD تبقى كما اعتُمدت؛ تكاليف EGP تتغير)`]
        : ["Open quotations re-checked", `${open.length} (prices in USD stay as approved; EGP costs move)`],
    );
  } else if (type === "Bank detail change") {
    if (IS_TEMP_MOCK) {
      if (ar) {
        evidence.push(["المورّد", "Port Said Welding Co. (S3) · مورّد معتمد منذ 2019"]);
        evidence.push(["الطلب", "حساب مستفيد جديد وصل بالبريد الإلكتروني، 16 نوفمبر 14:02"]);
        evidence.push(["الاتصال للتحقق", decisions[0]?.reason ?? "اتصل بالرقم المسجّل قبل الاعتماد"]);
        evidence.push(["القاعدة", "شخصان: المالية + الرئيس التنفيذي. المدفوعات إلى S3 موقوفة حتى يعتمد الاثنان."]);
      } else {
        evidence.push(["Supplier", "Port Said Welding Co. (S3) · approved supplier since 2019"]);
        evidence.push(["Request", "New beneficiary account received by email, 16 Nov 14:02"]);
        evidence.push(["Call-back", decisions[0]?.reason ?? "Call the number on file before approving"]);
        evidence.push(["Rule", "Two people: finance + CEO. Payments to S3 on hold until both approve."]);
      }
    } else {
      throw new TempMockError(
        "a bank-detail-change approval's evidence is fixed text about supplier S3: read the supplier, the request (when and how it came in) and the approval rule from the records",
      );
    }
  } else if (/alternative/i.test(type)) {
    if (IS_TEMP_MOCK) {
      if (ar) {
        evidence.push(["المطلوب", "أقطاب Lincoln Omnia 46، 3.2 مم (مواصفة العميل)"]);
        evidence.push(["المقترح", "ESAB OK 46.00، 3.2 مم — نفس فئة AWS E6013، مع شهادة المصنع"]);
        evidence.push(["العميل", "طلب الإصدار 2 مع بديل ESAB (بريد 12 نوفمبر)"]);
      } else {
        evidence.push(["Requested", "Lincoln Omnia 46 electrodes, 3.2 mm (customer's spec)"]);
        evidence.push(["Proposed", "ESAB OK 46.00, 3.2 mm — same AWS E6013 class, mill certificate attached"]);
        evidence.push(["Customer", "Asked for v2 with the ESAB alternative (email 12 Nov)"]);
      }
    } else {
      throw new TempMockError(
        "an alternative-product approval's evidence is fixed text (Lincoln Omnia 46 → ESAB OK 46.00): read the requested and proposed items and the customer's request from the case",
      );
    }
  }

  let payment: ApprovalView["payment"] = null;
  const po = await purchaseOrderOf(req, a);
  if (po) {
    const side = (po.supplierSide as Json | undefined) ?? {};
    const lineTotal = ((po.lines as { qty?: number; unitPrice?: number }[]) ?? []).reduce(
      (s, l) => s + num(l.qty) * num(l.unitPrice),
      0,
    );
    const poStatus = scalar(po.status);
    evidence.push([
      say("Purchase order", "أمر الشراء"),
      `${scalar(po.number)} · ${amount(po.currency, lineTotal)} · ${ar ? (PO_STATUS_AR[poStatus] ?? poStatus) : poStatus}`,
    ]);
    evidence.push([
      say("Pro forma", "الفاتورة المبدئية"),
      ar
        ? `${scalar(side.proforma) || "مرفقة"} · مقدّم ${num(side.depositPct, 50)}%`
        : `${scalar(side.proforma) || "attached"} · deposit ${num(side.depositPct, 50)}%`,
    ]);
    const payments = await all(req, "payments");
    const recorded = payments.some((p) => idOf(p.approval) === a.id);
    const paidOut = payments
      .filter((p) => p.direction === "out" && idOf(p.purchaseOrder) === po.id)
      .reduce((s, p) => s + num(p.amount), 0);
    const deposit = /deposit/i.test(type);
    const due =
      Math.round((deposit ? (num(po.total) * num(side.depositPct || 100)) / 100 : num(po.total) - paidOut) * 100) / 100;
    const supplier = await one(req, "suppliers", scalar(idOf(po.supplier)));
    payment = {
      po: scalar(po.id),
      purchaseOrder: scalar(po.number),
      supplier: scalar(supplier?.name),
      currency: scalar(po.currency),
      amount: due,
      amountText: amount(po.currency, due),
      kind: deposit ? "Deposit / advance" : "Balance",
      recorded,
      open: status !== "Rejected" && !(status === "Approved" && recorded),
      reference: outgoingBankReference(a),
    };
  }
  if (/deposit|payment/i.test(type)) {
    if (IS_TEMP_MOCK) {
      evidence.push(
        ar
          ? ["البيانات البنكية", "لم تتغير منذ 2025 — لا حاجة لاتصال تحقق"]
          : ["Bank details", "Unchanged since 2025 — no call-back needed"],
      );
    } else {
      throw new TempMockError(
        "a payment approval's \"Bank details\" evidence is fixed text (unchanged since 2025): read when the supplier's bank details last changed and whether they are verified",
      );
    }
  }
  if (a.detail && !(sales && quotationSubject(a)))
    evidence.push([say("Note from requester", "ملاحظة مقدّم الطلب"), scalar(a.detail)]);

  const deciders = approvers.map((x) => x.name).join(a.twoPerson ? " + " : or);
  return {
    canDecide,
    progress,
    whoDecides: ar
      ? `يقرّر: ${deciders}${note ? ` · ${note}` : ""}`
      : `${deciders} decide${approvers.length === 1 ? "s" : ""}${note ? ` · ${note}` : ""}`,
    why,
    afterYou,
    evidence: evidence.map(([label, value]) => `${label}: ${value}`).join("\n"),
    quotation: q ? scalar(q.id) : null,
    payment,
  };
}

export const view =
  <K extends keyof ApprovalView>(key: K) =>
  async (a: Json, req: PayloadRequest) =>
    (await approvalView(a, req))[key];

export const quotationsBeforeValidate: At<CollectionConfig, ["hooks", "beforeValidate", number]> = async ({
  data,
  operation,
  req,
}) => {
  if (operation !== "create" || !data?.case) return data;
  const c = (await req.payload.findByID({
    locale: req.locale,
    collection: "cases",
    id: String(idOf(data.case)),
    depth: 0,
  })) as {
    caseId?: string;
  };
  const { totalDocs } = await req.payload.count({
    locale: req.locale,
    collection: "quotations" as never,
    where: { case: { equals: idOf(data.case) } },
  });
  const n = String(c.caseId ?? "").replace(/\D/g, "");
  return {
    ...data,
    version: data.version ?? totalDocs + 1,
    number: data.number ?? `GS-Q-${n} v${totalDocs + 1}`,
  };
};

export const quotationsBeforeChange: At<CollectionConfig, ["hooks", "beforeChange", number]> = ({
  data,
  originalDoc,
  req,
}) => {
  const lines = (data.lines as { qty?: number; unitPrice?: number }[] | undefined) ?? [];
  const gross = lines.reduce((s, l) => s + (Number(l.qty) || 0) * (Number(l.unitPrice) || 0), 0);
  data.totalExVat = Math.round(gross * (1 - (Number(data.discountPct) || 0) / 100) * 100) / 100;
  if (
    originalDoc?.status === "Approved" &&
    data.status === "Approved" &&
    JSON.stringify(originalDoc.lines) !== JSON.stringify(data.lines)
  )
    throw ruleError(
      arabic(req)
        ? "هذا الإصدار معتمد. أنشئ إصدارًا معدَّلًا لتغيير البنود أو الأسعار."
        : "This version is approved. Create a revision to change lines or prices.",
    );
  if (data.status === "Approved" && originalDoc?.status !== "Approved" && req.user?.role !== "management")
    throw ruleError(arabic(req) ? "لا يعتمد عروض الأسعار إلا الإدارة." : "Only management can approve quotations.");
  return data;
};

export const quotationsAfterChange: At<CollectionConfig, ["hooks", "afterChange", number]> = async ({
  doc,
  previousDoc,
  req,
}) => {
  if (!req.context?.seed && previousDoc?.status !== doc.status)
    await logActivity(req, {
      case: idOf(doc.case),
      text: {
        en: `Quotation ${doc.number}: ${previousDoc?.status ?? "—"} → ${doc.status}.`,
        ar: `عرض السعر ${doc.number}: ${QUOTE_STATUS_AR[previousDoc?.status] ?? previousDoc?.status ?? "—"} ← ${QUOTE_STATUS_AR[doc.status] ?? doc.status}.`,
      },
    });
  return doc;
};

export const quotationsInternalMinMarginPct = computedHook(async (_q, req) => minMarginOf(req));

export const quotationsInternalBelowMinimum = computedHook(
  async (q, req) => num((q.internal as Json | undefined)?.marginPct) < (await minMarginOf(req)),
);

export const quotationsVersions = computedHook(async (q, req) => {
  if (req.context?.quotationVersions || !idOf(q.case)) return [];
  const { docs } = await req.payload.find({
    locale: req.locale,
    collection: "quotations" as never,
    where: { case: { equals: idOf(q.case) } } as never,
    sort: "version",
    limit: 0,
    depth: 0,
    context: { quotationVersions: true },
  } as never);
  return (docs as unknown as Json[]).map((v) => ({
    id: scalar(v.id),
    number: scalar(v.number),
    version: num(v.version),
    status: scalar(v.status),
    totalExVat: num(v.totalExVat),
    currency: scalar(v.currency),
  }));
});

export const approvalsAccessRead: At<CollectionConfig, ["access", "read"]> = ({ req }) => Boolean(req.user);

export const approvalsAccessCreate: At<CollectionConfig, ["access", "create"]> = ({ req }) => Boolean(req.user);

export const approvalsAccessUpdate: At<CollectionConfig, ["access", "update"]> = ({ req }) => Boolean(req.user);

export const approvalsAccessDelete: At<CollectionConfig, ["access", "delete"]> = ({ req }) =>
  req.user?.role === "management";

export const approvalsBeforeChange: At<CollectionConfig, ["hooks", "beforeChange", number]> = ({
  data,
  originalDoc,
  req,
}) => {
  const ar = arabic(req);
  const decisions = (data.decisions as { user?: unknown; decision?: string; at?: string }[] | undefined) ?? [];
  const before = (originalDoc?.decisions as unknown[] | undefined)?.length ?? 0;
  const approvers = ((data.approvers as unknown[] | undefined) ?? []).map(idOf);
  decisions.slice(before).forEach((d) => {
    const uid = idOf(d.user) ?? idOf(req.user);
    if (!req.context?.seed && uid !== idOf(req.user))
      throw ruleError(ar ? "لا يمكنك تسجيل إلا قرارك أنت." : "You can only record your own decision.");
    if (approvers.length && !approvers.includes(uid))
      throw ruleError(ar ? "لست من معتمدي هذا الطلب." : "You are not an approver for this request.");
    d.user = uid;
    d.at ??= new Date().toISOString();
  });
  const users = decisions.map((d) => idOf(d.user));
  if (new Set(users).size !== users.length)
    throw ruleError(ar ? "يقرّر كل معتمد مرة واحدة." : "Each approver decides once.");
  const approved = decisions.filter((d) => d.decision === "Approve").length;
  const needed = data.twoPerson ? 2 : 1;
  data.status = decisions.some((d) => d.decision === "Reject")
    ? "Rejected"
    : approved >= needed
      ? "Approved"
      : approved > 0
        ? `Approved 1 of ${needed}`
        : "Pending";
  return data;
};

export const approvalsAfterChange: At<CollectionConfig, ["hooks", "afterChange", number]> = async ({
  doc,
  previousDoc,
  req,
}) => {
  if (!req.context?.seed && previousDoc?.status !== doc.status)
    await logActivity(req, {
      case: idOf(doc.case),
      text: {
        en: `Approval “${doc.title}”: ${doc.status}.`,
        ar: `طلب الاعتماد «${doc.title}»: ${APPROVAL_STATUS_AR[doc.status] ?? doc.status}.`,
      },
    });
  return doc;
};

export const approvalsRequestedByDefaultValue: At<
  CollectionConfig,
  ["fields", number, { type: "row" }, "fields", number, { type: "relationship" }, "defaultValue"]
> = ({ user }) => user?.id as string;

export const approvalsRule = computedHook((a, req) =>
  a.twoPerson ? (arabic(req) ? "قاعدة الشخصين" : "Two-person rule") : "",
);

export const customerPOsBeforeChange: At<CollectionConfig, ["hooks", "beforeChange", number]> = ({ data }) => {
  const checks = (data.checks as { matches?: boolean; resolution?: string }[] | undefined) ?? [];
  const open = checks.filter((c) => !c.matches && !c.resolution).length;
  if (data.status !== "Cancelled") data.status = open ? "Blocked — mismatch" : "Validated";
  data.openMismatches = open;
  return data;
};

export const approvalsCanDecide = computedHook(view("canDecide"));

export const approvalsProgress = computedHook(view("progress"));

export const approvalsWhoDecides = computedHook(view("whoDecides"));

export const approvalsWhy = computedHook(view("why"));

export const approvalsAfterYou = computedHook(view("afterYou"));

export const approvalsEvidence = computedHook(view("evidence"));

export const approvalsQuotation = computedHook(view("quotation"));

export const approvalsPayment = computedHook(view("payment"));
