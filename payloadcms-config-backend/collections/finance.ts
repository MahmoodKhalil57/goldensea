import type { Config } from "../../lib/config.ts";
import { statusStrip } from "../../payloadcms-config-frontend/widgets/breakdowns.ts";
import { t } from "../../lib/i18n.ts";
import type { CollectionConfig } from "payload";
import { CURRENCIES, caseRef, financeAccess } from "./shared.ts";
import { computed, words } from "../../lib/collections.ts";
import { formats, tones, type CollectionAction, type CollectionSettings } from "saastemlycrm-design-system/contracts";
import { CASE_PLACEHOLDER, FINANCE_ROLES, labelled } from "./fulfilment.ts";

export const AGE_BUCKETS = ["Not due", "1–30 days", "31–60 days", "60+ days"] as const;

export const BASIS_AR: Record<string, string> = {
  Delivery: "تسليم",
  Milestone: "مرحلة إنجاز",
  Deposit: "مقدّم",
  Installment: "قسط",
  "Final balance": "الرصيد النهائي",
  "Service fees": "رسوم خدمة",
};
export const VAT_AR: Record<string, string> = {
  "14% standard": "14% قياسي",
  "0% — foreign vessel in transit": "0% — سفينة أجنبية عابرة",
  Exempt: "معفاة",
};

export const Invoices: Config<CollectionConfig> = {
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
      beforeList: [statusStrip("invoices", "status")],
    },
    useAsTitle: "number",
    defaultColumns: ["number", "case", "amount", "currency", "paid", "dueDate", "status"],
    group: t("collections_finance_invoices_group"),
  },
  access: financeAccess,
  hooks: {
    beforeValidate: ["#backend.collections.finance.invoicesBeforeValidate"],
    beforeChange: ["#backend.collections.finance.invoicesBeforeChange"],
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
          "#backend.collections.finance.invoicesBalanceUsd",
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
          "#backend.collections.finance.invoicesDaysOverdue",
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
          "#backend.collections.finance.invoicesAgeBucket",
        ),
      ],
    },
    computed(
      {
        name: "reminder",
        type: "group",
        label: t("collections_finance_invoices_5_label"),
        admin: {
          condition: "#frontend.collections.finance.invoicesCondition",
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
      "#backend.collections.finance.invoicesReminder",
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
          "#backend.collections.finance.invoicesBasisNote",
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
          "#backend.collections.finance.invoicesLinesSummary",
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
          "#backend.collections.finance.invoicesEInvoiceNote",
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
          "#backend.collections.finance.invoicesPaymentsNote",
        ),
      ],
    },
    computed(
      {
        name: "eInvoiceNext",
        type: "group",
        label: t("collections_finance_invoices_7_label"),
        admin: {
          condition: "#frontend.collections.finance.invoices7Condition",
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
      "#backend.collections.finance.invoicesEInvoiceNext",
    ),
    computed(
      {
        name: "paymentDraft",
        type: "group",
        label: t("collections_finance_invoices_8_label"),
        admin: {
          condition: "#frontend.collections.finance.invoices8Condition",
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
      "#backend.collections.finance.invoicesPaymentDraft",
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

export const Payments: Config<CollectionConfig> = {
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
    beforeChange: ["#backend.collections.finance.paymentsBeforeChange"],
    afterChange: ["#backend.collections.finance.paymentsAfterChange"],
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
            condition: "#frontend.collections.finance.paymentsInvoiceCondition",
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
            condition: "#frontend.collections.finance.paymentsBillCondition",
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
            condition: "#frontend.collections.finance.paymentsPurchaseOrderCondition",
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
        condition: "#frontend.collections.finance.paymentsApprovalCondition",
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
