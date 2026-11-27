import { t } from "../i18n/index.ts";
import type { CollectionConfig, PayloadRequest } from "payload";
import {
  CURRENCIES,
  autoNumber,
  caseRef,
  computed,
  daysSince,
  financeAccess,
  fxRates,
  idOf,
  logActivity,
  related,
  ruleError,
  scalar,
} from "./shared.ts";
import { words } from "./shared.ts";
import { IS_MOCK, IS_TEMP_MOCK, NotConnectedError, TempMockError } from "saastemlycrm-design-system/env";
import { formats, tones, type CollectionAction, type CollectionSettings } from "saastemlycrm-design-system/contracts";
import { CASE_PLACEHOLDER, FINANCE_ROLES, arabic, dayText, findAll, labelled, moneyText, once } from "./fulfilment.ts";

const customerPayments = (req: PayloadRequest) =>
  once(req, "payments-in", () => findAll(req, "payments", { direction: { equals: "in" } }));

export const AGE_BUCKETS = ["Not due", "1–30 days", "31–60 days", "60+ days"] as const;
const bucketOf = (days: number) => AGE_BUCKETS[days <= 0 ? 0 : days <= 30 ? 1 : days <= 60 ? 2 : 3];

const BASIS_AR: Record<string, string> = {
  Delivery: "تسليم",
  Milestone: "مرحلة إنجاز",
  Deposit: "مقدّم",
  Installment: "قسط",
  "Final balance": "الرصيد النهائي",
  "Service fees": "رسوم خدمة",
};
const VAT_AR: Record<string, string> = {
  "14% standard": "14% قياسي",
  "0% — foreign vessel in transit": "0% — سفينة أجنبية عابرة",
  Exempt: "معفاة",
};

const collectible = (inv: Record<string, unknown>) =>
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
import { widgets } from "saastemlycrm-design-system/contracts";

function incomingBankReference(inv: Record<string, unknown>): string {
  if (IS_MOCK) {
    return `TRX-77${scalar(inv.number).replace(/\D/g, "").slice(-3).padStart(3, "0")}`;
  } else {
    throw new NotConnectedError(
      "bank: the reference of the customer's incoming transfer for this invoice, from the bank statement or feed",
    );
  }
}

export const Invoices: CollectionConfig = {
  slug: "invoices",
  labels: {
    singular: t("collections_finance_invoices_labels_singular"),
    plural: t("collections_finance_invoices_labels_plural"),
  },
  custom: {
    edit: { steps: { field: "status", skip: ["Overdue", "Cancelled"] } },
    actions: [
      {
        label: words(t("collections_finance_invoices_custom_actions_0_label")),
        when: {
          "reminder.mode": { equals: "customer" },
          daysOverdue: { greater_than: -6 },
          balance: { greater_than: 0 },
        },
        roles: ["management", "finance-director", "operations"],
        call: { path: "/cash/reminder", body: { invoice: "$row.id" } },
        confirm: {
          heading: words(t("collections_finance_invoices_custom_actions_0_confirm_heading")),
          text: words(t("collections_finance_invoices_custom_actions_0_confirm_text")),
          label: words(t("collections_finance_invoices_custom_actions_0_confirm_label")),
        },
        fields: [
          {
            type: "textarea",
            name: "body",
            label: words(t("collections_finance_invoices_custom_actions_0_body_label")),
            required: true,
            defaultValue: "$row.reminder.body",
            admin: { rows: 10 },
          },
        ],
        done: words(t("collections_finance_invoices_custom_actions_0_done")),
      },
      {
        label: words(t("collections_finance_invoices_custom_actions_1_label")),
        when: {
          "reminder.mode": { equals: "internal" },
          daysOverdue: { greater_than: -6 },
          balance: { greater_than: 0 },
        },
        roles: ["management", "finance-director", "operations"],
        call: { path: "/cash/reminder", body: { invoice: "$row.id" } },
        confirm: {
          heading: words(t("collections_finance_invoices_custom_actions_1_confirm_heading")),
          text: words(t("collections_finance_invoices_custom_actions_1_confirm_text")),
          label: words(t("collections_finance_invoices_custom_actions_1_confirm_label")),
        },
        fields: [
          {
            type: "textarea",
            name: "body",
            label: words(t("collections_finance_invoices_custom_actions_1_body_label")),
            required: true,
            defaultValue: "$row.reminder.body",
            admin: { rows: 6 },
          },
        ],
        done: words(t("collections_finance_invoices_custom_actions_1_done")),
      },
      {
        label: words(t("collections_finance_invoices_custom_actions_2_label")),
        when: { "eInvoiceNext.mode": { equals: "refresh" } },
        roles: FINANCE_ROLES,
        call: { path: "/cash/einvoice", body: { invoice: "$row.id" } },
        reply: true,
      },
      ...(["foreign", "local"] as const).map((mode): CollectionAction => ({
        label: words(t("collections_finance_invoices_custom_actions_3_label")),
        when: { "eInvoiceNext.mode": { equals: mode } },
        roles: FINANCE_ROLES,
        call: { path: "/cash/einvoice", body: { invoice: "$row.id" } },
        prompt: words(t("collections_finance_invoices_custom_actions_3_prompt")),
        confirm: {
          heading: words(t("collections_finance_invoices_custom_actions_3_confirm_heading")),
          text: words(t("collections_finance_invoices_custom_actions_3_confirm_text")),
          label: words(t("collections_finance_invoices_custom_actions_3_confirm_label")),
          tone: "primary",
        },
        fields:
          mode === "local"
            ? [
                {
                  type: "text",
                  name: "taxId",
                  label: words(t("collections_finance_invoices_custom_actions_3_tax_id_label")),
                  defaultValue: "$row.billing.taxId",
                  admin: { description: "9 digits, from the customer's tax card on file." },
                },
              ]
            : undefined,
        reply: true,
      })),
      {
        label: words(t("collections_finance_invoices_custom_actions_4_label")),
        when: { balance: { greater_than: 0 }, status: { not_in: ["Draft", "Cancelled"] } },
        roles: FINANCE_ROLES,
        call: { path: "/cash/payment", body: { invoice: "$row.id" } },
        prompt: words(t("collections_finance_invoices_custom_actions_4_prompt")),
        fields: [
          {
            type: "number",
            name: "amount",
            label: words(t("collections_finance_invoices_custom_actions_4_amount_label")),
            required: true,
            defaultValue: "$row.balance",
            admin: { description: "$row.paymentDraft.note" },
          },
          {
            type: "text",
            name: "reference",
            label: words(t("collections_finance_invoices_custom_actions_4_reference_label")),
            defaultValue: "$row.paymentDraft.reference",
          },
        ],
        reply: true,
      },
    ],
  } satisfies CollectionSettings,
  admin: {
    components: {
      beforeList: [widgets({ widgets: [{ size: "s", counts: { collection: "invoices", field: "status" } }] })],
    },
    useAsTitle: "number",
    defaultColumns: ["number", "case", "amount", "currency", "paid", "dueDate", "status"],
    group: t("collections_finance_invoices_group"),
  },
  access: financeAccess,
  hooks: {
    beforeValidate: [autoNumber("invoices", "number", "INV/2026/")],
    beforeChange: [
      async ({ data, req, originalDoc }) => {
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
      },
    ],
  },
  fields: [
    {
      type: "row",
      fields: [
        {
          name: "number",
          type: "text",
          unique: true,
          label: t("collections_finance_invoices_0_number_label"),
          admin: {
            readOnly: true,
            description: t("collections_finance_invoices_0_number_description"),
          },
        },
        caseRef(true, {
          hint: t("collections_finance_invoices_0_1_hint"),
          placeholder: CASE_PLACEHOLDER,
        }),
        {
          name: "customer",
          type: "relationship",
          relationTo: "customers",
          required: true,
          label: t("collections_finance_invoices_0_customer_label"),
          admin: {
            description: t("collections_finance_invoices_0_customer_description"),
            placeholder: words(t("collections_finance_invoices_0_customer_placeholder")),
          },
        },
      ],
    },
    {
      type: "row",
      fields: [
        {
          name: "basis",
          type: "select",
          options: labelled(BASIS_AR),
          defaultValue: "Delivery",
          label: t("collections_finance_invoices_1_basis_label"),
          admin: {
            description: t("collections_finance_invoices_1_basis_description"),
            placeholder: words(t("collections_finance_invoices_1_basis_placeholder")),
          },
        },
        {
          name: "delivery",
          type: "relationship",
          relationTo: "deliveries",
          label: t("collections_finance_invoices_1_delivery_label"),
          admin: {
            description: t("collections_finance_invoices_1_delivery_description"),
            placeholder: words(t("collections_finance_invoices_1_delivery_placeholder")),
          },
        },
      ],
    },
    {
      name: "lines",
      type: "array",
      label: t("collections_finance_invoices_lines_label"),
      admin: {
        description: t("collections_finance_invoices_lines_description"),
      },
      custom: {
        about: t("collections_finance_invoices_lines_custom_about"),
      },
      fields: [
        {
          type: "row",
          fields: [
            {
              name: "lineNo",
              type: "number",
              min: 1,
              label: t("collections_finance_invoices_lines_line_no_label"),
              admin: {
                description: t("collections_finance_invoices_lines_line_no_description"),
                placeholder: words(t("collections_finance_invoices_lines_line_no_placeholder")),
              },
            },
            {
              name: "description",
              type: "text",
              required: true,
              localized: true,
              label: t("collections_finance_invoices_lines_description_label"),
              admin: {
                description: t("collections_finance_invoices_lines_description_description"),
                placeholder: words(t("collections_finance_invoices_lines_description_placeholder")),
              },
            },
            {
              name: "qty",
              type: "number",
              min: 0,
              required: true,
              label: t("collections_finance_invoices_lines_qty_label"),
              admin: {
                description: t("collections_finance_invoices_lines_qty_description"),
                placeholder: words(t("collections_finance_invoices_lines_qty_placeholder")),
              },
            },
            {
              name: "deliveredQty",
              type: "number",
              min: 0,
              label: t("collections_finance_invoices_lines_delivered_qty_label"),
              admin: {
                description: t("collections_finance_invoices_lines_delivered_qty_description"),
                placeholder: words(t("collections_finance_invoices_lines_delivered_qty_placeholder")),
              },
            },
            {
              name: "unitPrice",
              type: "number",
              min: 0,
              required: true,
              label: t("collections_finance_invoices_lines_unit_price_label"),
              admin: {
                description: t("collections_finance_invoices_lines_unit_price_description"),
                placeholder: words(t("collections_finance_invoices_lines_unit_price_placeholder")),
              },
            },
          ],
        },
      ],
    },
    {
      type: "row",
      fields: [
        {
          name: "currency",
          type: "select",
          options: CURRENCIES,
          defaultValue: "USD",
          label: t("collections_finance_invoices_3_currency_label"),
          admin: {
            description: t("collections_finance_invoices_3_currency_description"),
            placeholder: words(t("collections_finance_invoices_3_currency_placeholder")),
          },
        },
        {
          name: "amount",
          type: "number",
          min: 0,
          label: t("collections_finance_invoices_3_amount_label"),
          admin: {
            description: t("collections_finance_invoices_3_amount_description"),
            placeholder: words(t("collections_finance_invoices_3_amount_placeholder")),
          },
          custom: formats.money("currency"),
        },
        {
          name: "paid",
          type: "number",
          min: 0,
          defaultValue: 0,
          label: t("collections_finance_invoices_3_paid_label"),
          admin: {
            description: t("collections_finance_invoices_3_paid_description"),
            placeholder: words(t("collections_finance_invoices_3_paid_placeholder")),
          },
          custom: formats.money("currency"),
        },
        {
          name: "balance",
          type: "number",
          min: 0,
          label: t("collections_finance_invoices_3_balance_label"),
          admin: {
            readOnly: true,
            description: t("collections_finance_invoices_3_balance_description"),
          },
          custom: formats.money("currency"),
        },
      ],
    },
    {
      type: "row",
      fields: [
        computed(
          {
            name: "balanceUsd",
            type: "number",
            label: t("collections_finance_invoices_4_0_label"),
            admin: {
              description: t("collections_finance_invoices_4_0_description"),
            },
            custom: formats.money("USD"),
          },
          async (inv, req) => {
            const fx = await fxRates(req);
            const egp = (Number(inv.balance) || 0) * (fx[scalar(inv.currency) || "EGP"] ?? 1);
            return Math.round((egp / (fx.USD ?? 1)) * 100) / 100;
          },
        ),
        computed(
          {
            name: "daysOverdue",
            type: "number",
            label: t("collections_finance_invoices_4_1_label"),
            admin: {
              description: t("collections_finance_invoices_4_1_description"),
            },
            custom: formats.days(),
          },
          (inv) => (collectible(inv) ? daysSince(inv.dueDate) : 0),
        ),
        computed(
          {
            name: "ageBucket",
            type: "select",
            label: t("collections_finance_invoices_4_2_label"),
            options: labelled({
              "Not due": "غير مستحقة",
              "1–30 days": "1–30 يومًا",
              "31–60 days": "31–60 يومًا",
              "60+ days": "أكثر من 60 يومًا",
            } satisfies Record<(typeof AGE_BUCKETS)[number], string>),
            admin: {
              description: t("collections_finance_invoices_4_2_description"),
            },
            custom: tones({ "Not due": "success", "1–30 days": "warning", "31–60 days": "error", "60+ days": "error" }),
          },
          (inv) => (collectible(inv) ? bucketOf(daysSince(inv.dueDate)) : null),
        ),
      ],
    },
    computed(
      {
        name: "reminder",
        type: "group",
        label: t("collections_finance_invoices_5_label"),
        admin: {
          condition: () => false,
          description: t("collections_finance_invoices_5_description"),
        },
        fields: [
          {
            name: "mode",
            type: "text",
            label: t("collections_finance_invoices_5_mode_label"),
            admin: {
              description: t("collections_finance_invoices_5_mode_description"),
              placeholder: words(t("collections_finance_invoices_5_mode_placeholder")),
            },
          },
          {
            name: "to",
            type: "text",
            label: t("collections_finance_invoices_5_to_label"),
            admin: {
              description: t("collections_finance_invoices_5_to_description"),
              placeholder: words(t("collections_finance_invoices_5_to_placeholder")),
            },
          },
          {
            name: "subject",
            type: "text",
            label: t("collections_finance_invoices_5_subject_label"),
            admin: {
              description: t("collections_finance_invoices_5_subject_description"),
              placeholder: words(t("collections_finance_invoices_5_subject_placeholder")),
            },
          },
          {
            name: "body",
            type: "textarea",
            label: t("collections_finance_invoices_5_body_label"),
            admin: {
              description: t("collections_finance_invoices_5_body_description"),
              placeholder: words(t("collections_finance_invoices_5_body_placeholder")),
            },
          },
          {
            name: "note",
            type: "text",
            label: t("collections_finance_invoices_5_note_label"),
            admin: {
              description: t("collections_finance_invoices_5_note_description"),
              placeholder: words(t("collections_finance_invoices_5_note_placeholder")),
            },
          },
        ],
      },
      async (inv, req) =>
        collectible(inv) ? reminderDraft(inv, await related(req, "customers", inv.customer), req.locale) : null,
    ),
    {
      type: "row",
      fields: [
        computed(
          {
            name: "basisNote",
            type: "text",
            label: t("collections_finance_invoices_6_0_label"),
            admin: {
              description: t("collections_finance_invoices_6_0_description"),
            },
          },
          async (inv, req) => {
            const delivery = await related(req, "deliveries", inv.delivery);
            const basis = scalar(inv.basis) || "Delivery";
            return `${arabic(req) ? (BASIS_AR[basis] ?? basis) : basis}${delivery ? ` · ${scalar(delivery.number)}` : ""} · ${dayText(inv.issuedAt, req.locale)}`;
          },
        ),
        computed(
          {
            name: "linesSummary",
            type: "text",
            label: t("collections_finance_invoices_6_1_label"),
            admin: {
              description: t("collections_finance_invoices_6_1_description"),
            },
          },
          (inv, req) =>
            ((inv.lines as Record<string, unknown>[] | undefined) ?? [])
              .map(
                (l) =>
                  `L${scalar(l.lineNo)} · ${scalar(l.qty)}${l.deliveredQty != null ? (arabic(req) ? ` من ${scalar(l.deliveredQty)} مسلّمة` : ` of ${scalar(l.deliveredQty)} delivered`) : ""} × ${moneyText(Number(l.unitPrice) || 0, scalar(inv.currency))}`,
              )
              .join("; "),
        ),
        computed(
          {
            name: "eInvoiceNote",
            type: "text",
            label: t("collections_finance_invoices_6_2_label"),
            admin: {
              description: t("collections_finance_invoices_6_2_description"),
            },
          },
          (inv) => {
            const e = (inv.eInvoice ?? {}) as { error?: string; uuid?: string };
            return e.error || (e.uuid ? `UUID ${e.uuid}` : "");
          },
        ),
        computed(
          {
            name: "paymentsNote",
            type: "text",
            label: t("collections_finance_invoices_6_3_label"),
            admin: {
              description: t("collections_finance_invoices_6_3_description"),
            },
          },
          async (inv, req) => {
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
                (p) =>
                  `${dayText(p.paidAt, req.locale)} · ${scalar(p.reference)} · ${moneyText(Number(p.amount) || 0, cur)}`,
              ),
            ].join(" · ");
          },
        ),
      ],
    },
    computed(
      {
        name: "eInvoiceNext",
        type: "group",
        label: t("collections_finance_invoices_7_label"),
        admin: {
          condition: () => false,
          description: t("collections_finance_invoices_7_description"),
        },
        fields: [
          {
            name: "mode",
            type: "text",
            label: t("collections_finance_invoices_7_mode_label"),
            admin: {
              description: t("collections_finance_invoices_7_mode_description"),
              placeholder: words(t("collections_finance_invoices_7_mode_placeholder")),
            },
          },
          {
            name: "label",
            type: "text",
            label: t("collections_finance_invoices_7_label_label"),
            admin: {
              description: t("collections_finance_invoices_7_label_description"),
              placeholder: words(t("collections_finance_invoices_7_label_placeholder")),
            },
          },
          {
            name: "summary",
            type: "textarea",
            label: t("collections_finance_invoices_7_summary_label"),
            admin: {
              description: t("collections_finance_invoices_7_summary_description"),
              placeholder: words(t("collections_finance_invoices_7_summary_placeholder")),
            },
          },
        ],
      },
      async (inv, req) => {
        const ar = arabic(req);
        const e = (inv.eInvoice ?? {}) as { status?: string; error?: string };
        const status = e.status || "Not submitted";
        if (status === "Valid") return null;
        if (status === "Submitted")
          return { mode: "refresh", label: ar ? "تحديث الحالة" : "Refresh status", summary: "" };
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
      },
    ),
    computed(
      {
        name: "paymentDraft",
        type: "group",
        label: t("collections_finance_invoices_8_label"),
        admin: {
          condition: () => false,
          description: t("collections_finance_invoices_8_description"),
        },
        fields: [
          {
            name: "reference",
            type: "text",
            label: t("collections_finance_invoices_8_reference_label"),
            admin: {
              description: t("collections_finance_invoices_8_reference_description"),
              placeholder: words(t("collections_finance_invoices_8_reference_placeholder")),
            },
          },
          {
            name: "note",
            type: "text",
            label: t("collections_finance_invoices_8_note_label"),
            admin: {
              description: t("collections_finance_invoices_8_note_description"),
              placeholder: words(t("collections_finance_invoices_8_note_placeholder")),
            },
          },
        ],
      },
      (inv, req) =>
        Number(inv.balance) > 0
          ? {
              reference: incomingBankReference(inv),
              note: arabic(req)
                ? `الرصيد ${moneyText(Number(inv.balance), scalar(inv.currency))} · مستحق ${dayText(inv.dueDate, "ar")}. يُسجَّل بعد وصول المبلغ إلى البنك — النظام لا يحوّل أموالًا أبدًا.`
                : `Balance ${moneyText(Number(inv.balance), scalar(inv.currency))} · due ${dayText(inv.dueDate)}. Recorded after the money is in the bank — the system never moves money.`,
            }
          : null,
    ),
    {
      type: "row",
      fields: [
        {
          name: "issuedAt",
          type: "date",
          label: t("collections_finance_invoices_9_issued_at_label"),
          admin: {
            description: t("collections_finance_invoices_9_issued_at_description"),
          },
        },
        {
          name: "dueDate",
          type: "date",
          label: t("collections_finance_invoices_9_due_date_label"),
          admin: {
            description: t("collections_finance_invoices_9_due_date_description"),
          },
        },
        {
          name: "vatTreatment",
          type: "select",
          options: labelled(VAT_AR),
          defaultValue: "0% — foreign vessel in transit",
          label: t("collections_finance_invoices_9_vat_treatment_label"),
          admin: {
            description: t("collections_finance_invoices_9_vat_treatment_description"),
            placeholder: words(t("collections_finance_invoices_9_vat_treatment_placeholder")),
          },
          custom: {
            about: t("collections_finance_invoices_9_vat_treatment_custom_about"),
          },
        },
      ],
    },
    {
      name: "billing",
      type: "group",
      label: t("collections_finance_invoices_billing_label"),
      admin: {
        description: t("collections_finance_invoices_billing_description"),
      },
      fields: [
        {
          type: "row",
          fields: [
            {
              name: "legalEntity",
              type: "text",
              label: t("collections_finance_invoices_billing_legal_entity_label"),
              admin: {
                description: t("collections_finance_invoices_billing_legal_entity_description"),
                placeholder: words(t("collections_finance_invoices_billing_legal_entity_placeholder")),
              },
            },
            {
              name: "taxId",
              type: "text",
              label: t("collections_finance_invoices_billing_tax_id_label"),
              admin: {
                description: t("collections_finance_invoices_billing_tax_id_description"),
                placeholder: words(t("collections_finance_invoices_billing_tax_id_placeholder")),
              },
            },
          ],
        },
      ],
    },
    {
      name: "eInvoice",
      type: "group",
      label: t("collections_finance_invoices_e_invoice_label"),
      admin: {
        description: t("collections_finance_invoices_e_invoice_description"),
      },
      fields: [
        {
          type: "row",
          fields: [
            {
              name: "status",
              type: "select",
              label: t("collections_finance_invoices_e_invoice_0_status_label"),
              options: labelled({
                "Not submitted": "لم تُرسل",
                Submitted: "مُرسَلة",
                Valid: "صالحة",
                Invalid: "غير صالحة",
                Rejected: "مرفوضة",
                Cancelled: "ملغاة",
              }),
              defaultValue: "Not submitted",
              admin: {
                description: t("collections_finance_invoices_e_invoice_0_status_description"),
                placeholder: words(t("collections_finance_invoices_e_invoice_0_status_placeholder")),
              },
              custom: tones({
                "Not submitted": "neutral",
                Submitted: "info",
                Valid: "success",
                Invalid: "error",
                Rejected: "error",
                Cancelled: "neutral",
              }),
            },
            {
              name: "uuid",
              type: "text",
              label: t("collections_finance_invoices_e_invoice_0_uuid_label"),
              admin: {
                description: t("collections_finance_invoices_e_invoice_0_uuid_description"),
                placeholder: words(t("collections_finance_invoices_e_invoice_0_uuid_placeholder")),
              },
            },
            {
              name: "submittedAt",
              type: "date",
              label: t("collections_finance_invoices_e_invoice_0_submitted_at_label"),
              admin: {
                description: t("collections_finance_invoices_e_invoice_0_submitted_at_description"),
              },
            },
          ],
        },
        {
          name: "error",
          type: "text",
          label: t("collections_finance_invoices_e_invoice_error_label"),
          admin: {
            description: t("collections_finance_invoices_e_invoice_error_description"),
            placeholder: words(t("collections_finance_invoices_e_invoice_error_placeholder")),
          },
        },
      ],
    },
    {
      name: "status",
      type: "select",
      defaultValue: "Draft",
      label: t("collections_finance_invoices_status_label"),
      options: labelled({
        Draft: "مسودة",
        Open: "مفتوحة",
        "Partially paid": "مدفوعة جزئيًا",
        Paid: "مدفوعة",
        Overdue: "متأخرة",
        Cancelled: "ملغاة",
      }),
      custom: tones({
        Draft: "neutral",
        Open: "info",
        "Partially paid": "warning",
        Paid: "success",
        Overdue: "error",
        Cancelled: "neutral",
      }),
      admin: {
        position: "sidebar",
        description: t("collections_finance_invoices_status_description"),
        placeholder: words(t("collections_finance_invoices_status_placeholder")),
      },
    },
    {
      name: "collectionRule",
      type: "text",
      label: t("collections_finance_invoices_collection_rule_label"),
      admin: {
        position: "sidebar",
        readOnly: true,
        description: t("collections_finance_invoices_collection_rule_description"),
      },
    },
  ],
};

export const Payments: CollectionConfig = {
  slug: "payments",
  labels: {
    singular: t("collections_finance_payments_labels_singular"),
    plural: t("collections_finance_payments_labels_plural"),
  },
  admin: {
    useAsTitle: "reference",
    defaultColumns: ["reference", "direction", "amount", "currency", "paidAt", "status"],
    group: t("collections_finance_payments_group"),
  },
  defaultSort: "-paidAt",
  access: financeAccess,
  hooks: {
    beforeChange: [
      async ({ data, req }) => {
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
      },
    ],
    afterChange: [
      async ({ doc, operation, req }) => {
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
      },
    ],
  },
  fields: [
    {
      type: "row",
      fields: [
        {
          name: "direction",
          type: "select",
          required: true,
          label: t("collections_finance_payments_0_direction_label"),
          options: [
            { label: t("collections_finance_payments_0_direction_options_in_label"), value: "in" },
            { label: t("collections_finance_payments_0_direction_options_out_label"), value: "out" },
          ],
          admin: {
            description: t("collections_finance_payments_0_direction_description"),
            placeholder: words(t("collections_finance_payments_0_direction_placeholder")),
          },
        },
        {
          name: "reference",
          type: "text",
          required: true,
          label: t("collections_finance_payments_0_reference_label"),
          admin: {
            description: t("collections_finance_payments_0_reference_description"),
            placeholder: words(t("collections_finance_payments_0_reference_placeholder")),
          },
        },
        {
          name: "paidAt",
          type: "date",
          required: true,
          label: t("collections_finance_payments_0_paid_at_label"),
          admin: {
            description: t("collections_finance_payments_0_paid_at_description"),
          },
        },
      ],
    },
    {
      type: "row",
      fields: [
        {
          name: "amount",
          type: "number",
          min: 0,
          required: true,
          label: t("collections_finance_payments_1_amount_label"),
          admin: {
            description: t("collections_finance_payments_1_amount_description"),
            placeholder: words(t("collections_finance_payments_1_amount_placeholder")),
          },
          custom: formats.money("currency"),
        },
        {
          name: "currency",
          type: "select",
          options: CURRENCIES,
          required: true,
          label: t("collections_finance_payments_1_currency_label"),
          admin: {
            description: t("collections_finance_payments_1_currency_description"),
            placeholder: words(t("collections_finance_payments_1_currency_placeholder")),
          },
        },
        {
          name: "fxRate",
          type: "number",
          min: 0,
          label: t("collections_finance_payments_1_fx_rate_label"),
          admin: {
            description: t("collections_finance_payments_1_fx_rate_description"),
            placeholder: words(t("collections_finance_payments_1_fx_rate_placeholder")),
          },
        },
      ],
    },
    {
      type: "row",
      fields: [
        {
          name: "invoice",
          type: "relationship",
          relationTo: "invoices",
          label: t("collections_finance_payments_2_invoice_label"),
          admin: {
            condition: (_, s) => s?.direction === "in",
            description: t("collections_finance_payments_2_invoice_description"),
            placeholder: words(t("collections_finance_payments_2_invoice_placeholder")),
          },
        },
        {
          name: "bill",
          type: "relationship",
          relationTo: "supplier-bills",
          label: t("collections_finance_payments_2_bill_label"),
          admin: {
            condition: (_, s) => s?.direction === "out",
            description: t("collections_finance_payments_2_bill_description"),
            placeholder: words(t("collections_finance_payments_2_bill_placeholder")),
          },
        },
        {
          name: "purchaseOrder",
          type: "relationship",
          relationTo: "purchase-orders",
          label: t("collections_finance_payments_2_purchase_order_label"),
          admin: {
            condition: (_, s) => s?.direction === "out",
            description: t("collections_finance_payments_2_purchase_order_description"),
            placeholder: words(t("collections_finance_payments_2_purchase_order_placeholder")),
          },
        },
      ],
    },
    {
      name: "kind",
      type: "select",
      label: t("collections_finance_payments_kind_label"),
      options: labelled({
        "Deposit / advance": "مقدّم / دفعة مسبقة",
        Installment: "قسط",
        Balance: "رصيد",
        Full: "كامل",
      }),
      defaultValue: "Full",
      admin: {
        description: t("collections_finance_payments_kind_description"),
        placeholder: words(t("collections_finance_payments_kind_placeholder")),
      },
    },
    {
      name: "approval",
      type: "relationship",
      relationTo: "approvals",
      label: t("collections_finance_payments_approval_label"),
      admin: {
        condition: (_, s) => s?.direction === "out",
        description: t("collections_finance_payments_approval_description"),
        placeholder: words(t("collections_finance_payments_approval_placeholder")),
      },
    },
    {
      name: "status",
      type: "select",
      defaultValue: "Recorded",
      label: t("collections_finance_payments_status_label"),
      options: labelled({ Planned: "مخطط", Recorded: "مسجّل", Reconciled: "مسوّى", Reversed: "معكوس" }),
      admin: {
        position: "sidebar",
        description: t("collections_finance_payments_status_description"),
        placeholder: words(t("collections_finance_payments_status_placeholder")),
      },
    },
  ],
};
