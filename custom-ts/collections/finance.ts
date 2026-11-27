import { AGE_BUCKETS, BASIS_AR, VAT_AR } from "../../payloadcms-config/collections/finance.ts";
import {
  computedHook,
  autoNumber,
  daysSince,
  fxRates,
  idOf,
  logActivity,
  related,
  ruleError,
  scalar,
} from "../../lib/collections.ts";
import { t } from "../../lib/i18n.ts";
import type { CollectionConfig, PayloadRequest } from "payload";
import { IS_MOCK, IS_TEMP_MOCK, NotConnectedError, TempMockError } from "saastemlycrm-design-system/env";
import { arabic, dayText, findAll, moneyText, once } from "./fulfilment.ts";
import type { At } from "saastemlycrm-design-system/contracts";

export const customerPayments = (req: PayloadRequest) =>
  once(req, "payments-in", () => findAll(req, "payments", { direction: { equals: "in" } }));

export const bucketOf = (days: number) => AGE_BUCKETS[days <= 0 ? 0 : days <= 30 ? 1 : days <= 60 ? 2 : 3];

export const collectible = (inv: Record<string, unknown>) =>
  Number(inv.balance) > 0 && !["Draft", "Cancelled"].includes(String(inv.status));

const longDay = {
  en: new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" }),
  ar: new Intl.DateTimeFormat("ar-EG-u-nu-latn", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" }),
};

export function reminderDraft(
  inv: Record<string, unknown>,
  customer: Record<string, unknown> | null,
  locale?: string | null,
) {
  if (IS_TEMP_MOCK) {
    return cannedReminderDraft(inv, customer, locale);
  } else {
    throw new TempMockError(
      "reminderDraft is canned template text with a fixed confidence (0.92) and a hard-coded escalation contact (Karim Balbaa): the AI's draft, its confidence and the account's escalation owner",
    );
  }
}

function cannedReminderDraft(
  inv: Record<string, unknown>,
  customer: Record<string, unknown> | null,
  locale?: string | null,
) {
  const ar = locale === "ar";
  const rule = scalar(customer?.contactRule) || "allowed";
  const days = daysSince(inv.dueDate);
  const cur = scalar(inv.currency);
  const amount = `${cur} ${Number(inv.balance ?? 0).toLocaleString("en-US", { minimumFractionDigits: 2 })}`;
  const due = inv.dueDate ? longDay[ar ? "ar" : "en"].format(new Date(scalar(inv.dueDate))) : "—";
  const when = ar
    ? days > 0
      ? `متأخرة ${days} يومًا`
      : `مستحقة في ${due}`
    : days > 0
      ? `${days} days overdue`
      : `due ${due}`;
  const name = scalar(customer?.name);
  const number = scalar(inv.number);
  if (rule === "do-not-chase")
    return {
      mode: "internal",
      rule,
      title: ar ? `داخلي: ${number} ${amount} ${when} — ${name}` : `Internal: ${number} ${amount} ${when} — ${name}`,
      body: ar
        ? `لا تجوز مطالبة ${name} (قاعدة الحساب). راجع موعد السداد مع مسؤول الحساب في المكالمة المجدولة التالية، وصعّد الأمر إلى Karim Balbaa إذا بقيت مفتوحة بعد 60 يومًا. لن تُرسل أي رسالة إلى العميل.`
        : `${name} must not be chased (account rule). Check the payment run with the account owner at the next scheduled call; escalate to Karim Balbaa if still open after 60 days. No message goes to the customer.`,
      confidence: 1,
    };
  const contact = ((customer?.contacts as { name?: string; email?: string }[] | undefined) ?? [])[0];
  const first = contact?.name ? contact.name.split(" ")[0] : "";
  const paid = Number(inv.paid) || 0;
  if (ar)
    return {
      mode: "customer",
      rule,
      to: contact?.email ?? scalar(customer?.contactEmail),
      title: `تذكير: ${number} ${when} — ${name}`,
      subject: `فاتورة Golden Sea رقم ${number} — ${amount} ${days > 0 ? "متأخرة" : `مستحقة في ${due}`}`,
      body: `${first ? `عزيزي ${first}،` : "السادة فريق الحسابات المحترمون،"}

فاتورتنا رقم ${number} بمبلغ ${amount} ${days > 0 ? `استُحقت في ${due}` : `تستحق في ${due}`}${paid ? ` (الرصيد بعد دفعتكم البالغة ${cur} ${paid.toLocaleString("en-US")})` : ""}. هل يمكنكم إفادتنا بموعد جدولة سدادها؟ مرفق نسخة من الفاتورة وإذن التسليم الموقّع.

إذا كانت قد سُدّدت بالفعل، فنرجو إرسال إشعار التحويل لنتمكن من تخصيصه.

مع خالص التحية،
Golden Sea — الحسابات`,
      confidence: 0.92,
      note:
        rule === "one-follow-up"
          ? "قاعدة الحساب: متابعة واحدة لكل فاتورة — وهذه هي؛ التذكيرات اللاحقة داخلية."
          : "قاعدة الحساب: المتابعات مسموحة.",
    };
  const greeting = first ? `Dear ${first},` : "Dear accounts team,";
  return {
    mode: "customer",
    rule,
    to: contact?.email ?? scalar(customer?.contactEmail),
    title: `Reminder: ${number} ${when} — ${name}`,
    subject: `Golden Sea invoice ${number} — ${amount} ${days > 0 ? "overdue" : `due ${due}`}`,
    body: `${greeting}

Our invoice ${number} for ${amount} ${days > 0 ? `fell due on ${due}` : `is due on ${due}`}${paid ? ` (balance after your payment of ${cur} ${paid.toLocaleString("en-US")})` : ""}. Could you let us know when it is scheduled for payment? A copy of the invoice and the signed delivery note are attached.

If it has already been paid, please send us the remittance so we can allocate it.

Kind regards,
Golden Sea — Accounts`,
    confidence: 0.92,
    note:
      rule === "one-follow-up"
        ? "Account rule: one follow-up per invoice — this is it; later reminders are internal."
        : "Account rule: follow-ups allowed.",
  };
}

export function incomingBankReference(inv: Record<string, unknown>): string {
  if (IS_MOCK) {
    return `TRX-77${scalar(inv.number).replace(/\D/g, "").slice(-3).padStart(3, "0")}`;
  } else {
    throw new NotConnectedError(
      "bank: the reference of the customer's incoming transfer for this invoice, from the bank statement or feed",
    );
  }
}

export const invoicesBeforeValidate: At<CollectionConfig, ["hooks", "beforeValidate", number]> = autoNumber(
  "invoices",
  "number",
  "INV/2026/",
);

export const invoicesBeforeChange: At<CollectionConfig, ["hooks", "beforeChange", number]> = async ({
  data,
  req,
  originalDoc,
}) => {
  const lines = (data.lines as { qty?: number; unitPrice?: number; lineNo?: number }[] | undefined) ?? [];
  data.amount =
    Math.round(lines.reduce((s, l) => s + (Number(l.qty) || 0) * (Number(l.unitPrice) || 0), 0) * 100) / 100 ||
    data.amount;
  data.balance = Math.max(0, (Number(data.amount) || 0) - (Number(data.paid) || 0));
  if (data.status !== "Draft" && data.status !== "Cancelled")
    data.status =
      data.balance === 0
        ? "Paid"
        : daysSince(data.dueDate) > 0
          ? "Overdue"
          : Number(data.paid) > 0
            ? "Partially paid"
            : "Open";
  if (data.case && !req.context?.seed) {
    const { docs } = await req.payload.find({
      locale: req.locale,
      collection: "invoices" as never,
      where: { case: { equals: idOf(data.case) } },
      depth: 0,
      limit: 0,
    });
    const others = docs.filter((d) => (d as { id: string }).id !== originalDoc?.id) as {
      lines?: { lineNo?: number; qty?: number }[];
      status?: string;
    }[];
    for (const l of lines) {
      const already = others
        .filter((o) => o.status !== "Cancelled")
        .flatMap((o) => o.lines ?? [])
        .filter((x) => x.lineNo === l.lineNo)
        .reduce((s, x) => s + (Number(x.qty) || 0), 0);
      const delivered = Number((l as { deliveredQty?: number }).deliveredQty ?? Infinity);
      if (already + (Number(l.qty) || 0) > delivered)
        throw ruleError(
          arabic(req)
            ? `البند ${l.lineNo}: الفوترة تتجاوز الكمية المسلّمة (فُوتر ${already} بالفعل).`
            : `Line ${l.lineNo}: invoicing more than delivered (${already} already invoiced).`,
        );
    }
  }
  return data;
};

export const invoicesBalanceUsd = computedHook(async (inv, req) => {
  const fx = await fxRates(req);
  const egp = (Number(inv.balance) || 0) * (fx[scalar(inv.currency) || "EGP"] ?? 1);
  return Math.round((egp / (fx.USD ?? 1)) * 100) / 100;
});

export const invoicesDaysOverdue = computedHook((inv) => (collectible(inv) ? daysSince(inv.dueDate) : 0));

export const invoicesAgeBucket = computedHook((inv) => (collectible(inv) ? bucketOf(daysSince(inv.dueDate)) : null));

export const invoicesCondition = () => false;

export const invoicesReminder = computedHook(async (inv, req) =>
  collectible(inv) ? reminderDraft(inv, await related(req, "customers", inv.customer), req.locale) : null,
);

export const invoicesBasisNote = computedHook(async (inv, req) => {
  const delivery = await related(req, "deliveries", inv.delivery);
  const basis = scalar(inv.basis) || "Delivery";
  return `${arabic(req) ? (BASIS_AR[basis] ?? basis) : basis}${delivery ? ` · ${scalar(delivery.number)}` : ""} · ${dayText(inv.issuedAt, req.locale)}`;
});

export const invoicesLinesSummary = computedHook((inv, req) =>
  ((inv.lines as Record<string, unknown>[] | undefined) ?? [])
    .map(
      (l) =>
        `L${scalar(l.lineNo)} · ${scalar(l.qty)}${l.deliveredQty != null ? (arabic(req) ? ` من ${scalar(l.deliveredQty)} مسلّمة` : ` of ${scalar(l.deliveredQty)} delivered`) : ""} × ${moneyText(Number(l.unitPrice) || 0, scalar(inv.currency))}`,
    )
    .join("; "),
);

export const invoicesEInvoiceNote = computedHook((inv) => {
  const e = (inv.eInvoice ?? {}) as { error?: string; uuid?: string };
  return e.error || (e.uuid ? `UUID ${e.uuid}` : "");
});

export const invoicesPaymentsNote = computedHook(async (inv, req) => {
  const ar = arabic(req);
  const cur = scalar(inv.currency);
  const payments = req.context?.seed
    ? []
    : (await customerPayments(req)).filter((p) => idOf(p.invoice) === idOf(inv.id));
  return [
    Number(inv.balance) > 0
      ? ar
        ? `الرصيد ${moneyText(Number(inv.balance), cur)} مستحق ${dayText(inv.dueDate, "ar")}`
        : `Balance ${moneyText(Number(inv.balance), cur)} due ${dayText(inv.dueDate)}`
      : ar
        ? "مسدَّدة"
        : "Settled",
    ...payments.map(
      (p) => `${dayText(p.paidAt, req.locale)} · ${scalar(p.reference)} · ${moneyText(Number(p.amount) || 0, cur)}`,
    ),
  ].join(" · ");
});

export const invoices7Condition = () => false;

export const invoicesEInvoiceNext = computedHook(async (inv, req) => {
  const ar = arabic(req);
  const e = (inv.eInvoice ?? {}) as { status?: string; error?: string };
  const status = e.status || "Not submitted";
  if (status === "Valid") return null;
  if (status === "Submitted") return { mode: "refresh", label: ar ? "تحديث الحالة" : "Refresh status", summary: "" };
  const billing = (inv.billing ?? {}) as { legalEntity?: string };
  const customer = billing.legalEntity ? null : await related(req, "customers", inv.customer);
  const vat = scalar(inv.vatTreatment);
  return {
    mode: inv.vatTreatment === "14% standard" ? "local" : "foreign",
    label: ar
      ? status === "Rejected"
        ? "تصحيح وإعادة الإرسال"
        : e.error
          ? "إعادة المحاولة (آمنة)"
          : "توقيع وإرسال"
      : status === "Rejected"
        ? "Correct & resubmit"
        : e.error
          ? "Retry (safe)"
          : "Sign & submit",
    summary: [
      `${billing.legalEntity || scalar(customer?.name)} · ${moneyText(Number(inv.amount) || 0, scalar(inv.currency))} · ${ar ? (VAT_AR[vat] ?? vat) : vat}`,
      ...(e.error ? ["", e.error] : []),
      "",
      ar
        ? "يُوقَّع بالتوقيع الإلكتروني لـ Golden Sea ثم يُرسل؛ رقم الفاتورة هو مفتاح منع التكرار، فلا تُنشئ إعادة المحاولة إرسالًا ثانيًا أبدًا."
        : "Signed with Golden Sea's e-signature and submitted; the invoice number is the idempotency key, so a retry never creates a second submission.",
    ].join("\n"),
  };
});

export const invoices8Condition = () => false;

export const invoicesPaymentDraft = computedHook((inv, req) =>
  Number(inv.balance) > 0
    ? {
        reference: incomingBankReference(inv),
        note: arabic(req)
          ? `الرصيد ${moneyText(Number(inv.balance), scalar(inv.currency))} · مستحق ${dayText(inv.dueDate, "ar")}. يُسجَّل بعد وصول المبلغ إلى البنك — النظام لا يحوّل أموالًا أبدًا.`
          : `Balance ${moneyText(Number(inv.balance), scalar(inv.currency))} · due ${dayText(inv.dueDate)}. Recorded after the money is in the bank — the system never moves money.`,
      }
    : null,
);

export const paymentsBeforeChange: At<CollectionConfig, ["hooks", "beforeChange", number]> = async ({ data, req }) => {
  if (data.direction === "out" && data.status === "Recorded" && !req.context?.seed) {
    const approval = data.approval
      ? ((await req.payload
          .findByID({ collection: "approvals" as never, id: String(idOf(data.approval)), depth: 0 })
          .catch(() => null)) as { status?: string } | null)
      : null;
    if (approval?.status !== "Approved")
      throw ruleError(
        arabic(req)
          ? "تحتاج المدفوعات الصادرة إلى طلب اعتماد معتمد (مقدّم / دفعة)."
          : "Outgoing payments need an approved approval (deposit / payment).",
      );
  }
  return data;
};

export const paymentsAfterChange: At<CollectionConfig, ["hooks", "afterChange", number]> = async ({
  doc,
  operation,
  req,
}) => {
  if (operation !== "create" || doc.direction !== "in" || !doc.invoice || req.context?.seed) return doc;
  const inv = (await req.payload.findByID({
    locale: req.locale,
    collection: "invoices" as never,
    id: String(idOf(doc.invoice)),
    depth: 0,
  })) as { paid?: number; number?: string; case?: unknown };
  await req.payload.update({
    collection: "invoices" as never,
    id: String(idOf(doc.invoice)),
    data: { paid: (Number(inv.paid) || 0) + Number(doc.amount) } as never,
    req,
  });
  await logActivity(req, {
    case: idOf(inv.case),
    text: t("collections_finance_payments_after_change_text", {
      currency: doc.currency,
      amount: doc.amount,
      number: inv.number,
    }),
  });
  return doc;
};

export const paymentsInvoiceCondition: At<
  CollectionConfig,
  ["fields", number, { type: "row" }, "fields", number, { type: "relationship" }, "admin", "condition"]
> = (_, s) => s?.direction === "in";

export const paymentsBillCondition: At<
  CollectionConfig,
  ["fields", number, { type: "row" }, "fields", number, { type: "relationship" }, "admin", "condition"]
> = (_, s) => s?.direction === "out";

export const paymentsPurchaseOrderCondition: At<
  CollectionConfig,
  ["fields", number, { type: "row" }, "fields", number, { type: "relationship" }, "admin", "condition"]
> = (_, s) => s?.direction === "out";

export const paymentsApprovalCondition: At<
  CollectionConfig,
  ["fields", number, { type: "relationship" }, "admin", "condition"]
> = (_, s) => s?.direction === "out";
