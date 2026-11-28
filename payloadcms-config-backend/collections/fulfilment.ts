import * as link from "../../payloadcms-config-frontend/links.ts";
import type { CollectionConfig } from "payload";
import { choices, computed, words } from "../../lib/collections.ts";
import type { Config } from "../../lib/config.ts";
import { t } from "../../lib/i18n.ts";
import { formats, tones, type CollectionSettings } from "saastemlycrm-design-system/contracts";
import { CURRENCIES, WAREHOUSES, WAREHOUSE_OPTIONS, caseRef, deskAccess, evidence, financeAccess } from "./shared.ts";
import type { payableOf } from "../../custom-ts-backend/collections/fulfilment.ts";

export type Doc = Record<string, unknown>;

export const labelled = (ar: Record<string, string>) => choices(Object.keys(ar), ar);

export const APPROVAL_STATUS_AR: Record<string, string> = {
  Pending: "بانتظار القرار",
  "Approved 1 of 2": "اعتُمد 1 من 2",
  Approved: "معتمد",
  Rejected: "مرفوض",
};

export const FINANCE_ROLES = ["management", "finance-director", "operations"];

export const PO_STATUS_AR: Record<string, string> = {
  Draft: "مسودة",
  "Awaiting approval": "بانتظار الاعتماد",
  Confirmed: "مؤكَّد",
  Acknowledged: "أقرّه المورّد",
  "Deposit paid": "المقدّم مدفوع",
  "Partially received": "مستلم جزئيًا",
  Received: "مستلم",
  Billed: "مفوتر",
  Closed: "مغلق",
  Cancelled: "ملغى",
};

export const QC_AR: Record<string, string> = {
  OK: "سليم",
  Short: "ناقص",
  Damaged: "تالف",
  "Wrong item": "صنف خاطئ",
  "Shelf life too short": "مدة الصلاحية قصيرة",
  "Certificate missing": "الشهادة ناقصة",
};

export const CASE_PLACEHOLDER = t("collections_fulfilment_case_placeholder");

export const BILL_STATUS_AR: Record<string, string> = {
  Received: "مستلمة",
  Matched: "مطابَقة",
  "On hold": "معلّقة",
  "Approved for payment": "معتمدة للدفع",
  Paid: "مدفوعة",
  "Credit note": "إشعار دائن",
  Cancelled: "ملغاة",
};

export const PAYABLE_STAGES = [
  "Deposit to pay",
  "Balance due",
  "Bill matched",
  "Balance on delivery",
  "Awaiting bill",
  "Bill on hold",
] as const;

export type Payable = NonNullable<ReturnType<typeof payableOf>>;

export const PurchaseOrders: Config<CollectionConfig> = {
  slug: "purchase-orders",
  labels: {
    singular: t("collections_fulfilment_purchase_orders_labels_singular"),
    plural: t("collections_fulfilment_purchase_orders_labels_plural"),
  },
  custom: {
    actions: [
      {
        label: words(t("collections_fulfilment_purchase_orders_custom_actions_label")),
        when: { "payable.requestable": { equals: true } },
        roles: FINANCE_ROLES,
        call: { path: "/cash/request-approval", body: { payable: "$row.id" } },
        confirm: {
          heading: words(t("collections_fulfilment_purchase_orders_custom_actions_confirm_heading")),
          text: words(t("collections_fulfilment_purchase_orders_custom_actions_confirm_text")),
          label: words(t("collections_fulfilment_purchase_orders_custom_actions_confirm_label")),
        },
        done: words(t("collections_fulfilment_purchase_orders_custom_actions_done")),
      },
    ],
  } satisfies CollectionSettings,
  admin: {
    useAsTitle: "number",
    defaultColumns: ["number", "case", "supplier", "total", "currency", "status"],
    group: t("collections_fulfilment_purchase_orders_group"),
  },
  access: {
    read: "#backend.collections.fulfilment.purchaseOrdersAccessRead",
    create: "#backend.collections.fulfilment.purchaseOrdersAccessCreate",
    update: "#backend.collections.fulfilment.purchaseOrdersAccessUpdate",
    delete: "#lib.collections.management",
  },
  hooks: {
    beforeValidate: ["#backend.collections.fulfilment.purchaseOrdersBeforeValidate"],
    beforeChange: [
      "#backend.collections.fulfilment.purchaseOrdersBeforeChange",
      "#backend.machines.purchaseOrderStatusMove",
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
          label: t("collections_fulfilment_purchase_orders_0_number_label"),
          admin: {
            readOnly: true,
            description: t("collections_fulfilment_purchase_orders_0_number_description"),
          },
        },
        caseRef(true, {
          placeholder: CASE_PLACEHOLDER,
          hint: t("collections_fulfilment_purchase_orders_0_1_hint"),
        }),
        {
          name: "supplier",
          type: "relationship",
          relationTo: "suppliers",
          required: true,
          label: t("collections_fulfilment_purchase_orders_0_supplier_label"),
          admin: {
            description: t("collections_fulfilment_purchase_orders_0_supplier_description"),
            placeholder: words(t("collections_fulfilment_purchase_orders_0_supplier_placeholder")),
          },
        },
      ],
    },
    {
      name: "lines",
      type: "array",
      minRows: 1,
      label: t("collections_fulfilment_purchase_orders_lines_label"),
      admin: {
        description: t("collections_fulfilment_purchase_orders_lines_description"),
      },
      fields: [
        {
          type: "row",
          fields: [
            {
              name: "lineNo",
              type: "number",
              min: 1,
              required: true,
              label: t("collections_fulfilment_purchase_orders_lines_0_line_no_label"),
              admin: {
                description: t("collections_fulfilment_purchase_orders_lines_0_line_no_description"),
                placeholder: words(t("collections_fulfilment_purchase_orders_lines_0_line_no_placeholder")),
              },
            },
            {
              name: "offer",
              type: "relationship",
              relationTo: "offers",
              label: t("collections_fulfilment_purchase_orders_lines_0_offer_label"),
              admin: {
                description: t("collections_fulfilment_purchase_orders_lines_0_offer_description"),
                placeholder: words(t("collections_fulfilment_purchase_orders_lines_0_offer_placeholder")),
              },
            },
            {
              name: "description",
              type: "text",
              required: true,
              localized: true,
              label: t("collections_fulfilment_purchase_orders_lines_0_description_label"),
              admin: {
                description: t("collections_fulfilment_purchase_orders_lines_0_description_description"),
                placeholder: words(t("collections_fulfilment_purchase_orders_lines_0_description_placeholder")),
              },
            },
          ],
        },
        {
          type: "row",
          fields: [
            {
              name: "qty",
              type: "number",
              min: 0,
              required: true,
              label: t("collections_fulfilment_purchase_orders_lines_1_qty_label"),
              admin: {
                description: t("collections_fulfilment_purchase_orders_lines_1_qty_description"),
                placeholder: words(t("collections_fulfilment_purchase_orders_lines_1_qty_placeholder")),
              },
            },
            {
              name: "unitPrice",
              type: "number",
              min: 0,
              required: true,
              access: { read: "#lib.collections.costVisible" },
              label: t("collections_fulfilment_purchase_orders_lines_1_unit_price_label"),
              admin: {
                description: t("collections_fulfilment_purchase_orders_lines_1_unit_price_description"),
                placeholder: words(t("collections_fulfilment_purchase_orders_lines_1_unit_price_placeholder")),
              },
            },
            {
              name: "scheduledFor",
              type: "date",
              label: t("collections_fulfilment_purchase_orders_lines_1_scheduled_for_label"),
              admin: {
                description: t("collections_fulfilment_purchase_orders_lines_1_scheduled_for_description"),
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
          required: true,
          defaultValue: "EGP",
          label: t("collections_fulfilment_purchase_orders_2_currency_label"),
          admin: {
            description: t("collections_fulfilment_purchase_orders_2_currency_description"),
            placeholder: words(t("collections_fulfilment_purchase_orders_2_currency_placeholder")),
          },
        },
        {
          name: "total",
          type: "number",
          min: 0,
          access: { read: "#lib.collections.costVisible" },
          label: t("collections_fulfilment_purchase_orders_2_total_label"),
          admin: {
            readOnly: true,
            description: t("collections_fulfilment_purchase_orders_2_total_description"),
          },
          custom: formats.money("currency"),
        },
        {
          name: "deliverTo",
          type: "select",
          label: t("collections_fulfilment_purchase_orders_2_deliver_to_label"),
          admin: {
            description: t("collections_fulfilment_purchase_orders_2_deliver_to_description"),
            placeholder: words(t("collections_fulfilment_purchase_orders_2_deliver_to_placeholder")),
          },
          options: [
            ...WAREHOUSE_OPTIONS.map((o) => ({
              label: { en: `Warehouse · ${o.label.en}`, ar: `مخزن · ${o.label.ar}` },
              value: o.value,
            })),
            {
              label: t("collections_fulfilment_purchase_orders_2_deliver_to_options_direct_to_vessel_dropship_label"),
              value: "Direct to vessel (dropship)",
            },
          ],
          custom: tones({
            ...Object.fromEntries(WAREHOUSES.map((w) => [w, "neutral" as const])),
            "Direct to vessel (dropship)": "info",
          }),
        },
      ],
    },
    computed(
      {
        name: "linesSummary",
        type: "text",
        label: t("collections_fulfilment_purchase_orders_3_label"),
        admin: {
          description: t("collections_fulfilment_purchase_orders_3_description"),
        },
      },
      "#backend.collections.fulfilment.purchaseOrdersLinesSummary",
    ),
    {
      name: "recheck",
      type: "array",
      label: t("collections_fulfilment_purchase_orders_recheck_label"),
      labels: {
        singular: t("collections_fulfilment_purchase_orders_recheck_labels_singular"),
        plural: t("collections_fulfilment_purchase_orders_recheck_labels_plural"),
      },
      admin: {
        description: t("collections_fulfilment_purchase_orders_recheck_description"),
      },
      fields: [
        {
          type: "row",
          fields: [
            {
              name: "item",
              type: "text",
              required: true,
              localized: true,
              label: t("collections_fulfilment_purchase_orders_recheck_item_label"),
              admin: {
                description: t("collections_fulfilment_purchase_orders_recheck_item_description"),
                placeholder: words(t("collections_fulfilment_purchase_orders_recheck_item_placeholder")),
              },
            },
            {
              name: "atQuotation",
              type: "text",
              label: t("collections_fulfilment_purchase_orders_recheck_at_quotation_label"),
              admin: {
                description: t("collections_fulfilment_purchase_orders_recheck_at_quotation_description"),
                placeholder: words(t("collections_fulfilment_purchase_orders_recheck_at_quotation_placeholder")),
              },
            },
            {
              name: "now",
              type: "text",
              label: t("collections_fulfilment_purchase_orders_recheck_now_label"),
              admin: {
                description: t("collections_fulfilment_purchase_orders_recheck_now_description"),
                placeholder: words(t("collections_fulfilment_purchase_orders_recheck_now_placeholder")),
              },
            },
            {
              name: "ok",
              type: "checkbox",
              defaultValue: true,
              label: t("collections_fulfilment_purchase_orders_recheck_ok_label"),
              admin: {
                description: t("collections_fulfilment_purchase_orders_recheck_ok_description"),
              },
            },
          ],
        },
      ],
    },
    {
      name: "recheckDone",
      type: "checkbox",
      label: t("collections_fulfilment_purchase_orders_recheck_done_label"),
      defaultValue: false,
      admin: {
        description: t("collections_fulfilment_purchase_orders_recheck_done_description"),
      },
    },
    {
      name: "supplierSide",
      type: "group",
      label: t("collections_fulfilment_purchase_orders_supplier_side_label"),
      admin: {
        description: t("collections_fulfilment_purchase_orders_supplier_side_description"),
      },
      fields: [
        {
          type: "row",
          fields: [
            {
              name: "acknowledgedAt",
              type: "date",
              label: t("collections_fulfilment_purchase_orders_supplier_side_0_acknowledged_at_label"),
              admin: {
                description: t("collections_fulfilment_purchase_orders_supplier_side_0_acknowledged_at_description"),
              },
            },
            {
              name: "proforma",
              type: "text",
              label: t("collections_fulfilment_purchase_orders_supplier_side_0_proforma_label"),
              admin: {
                description: t("collections_fulfilment_purchase_orders_supplier_side_0_proforma_description"),
                placeholder: words(t("collections_fulfilment_purchase_orders_supplier_side_0_proforma_placeholder")),
              },
            },
            evidence("proformaFile", t("collections_fulfilment_purchase_orders_supplier_side_0_2"), {
              hint: t("collections_fulfilment_purchase_orders_supplier_side_0_2_hint"),
            }),
          ],
        },
        {
          type: "row",
          fields: [
            {
              name: "depositPct",
              type: "number",
              min: 0,
              max: 100,
              label: t("collections_fulfilment_purchase_orders_supplier_side_1_deposit_pct_label"),
              admin: {
                description: t("collections_fulfilment_purchase_orders_supplier_side_1_deposit_pct_description"),
                placeholder: words(t("collections_fulfilment_purchase_orders_supplier_side_1_deposit_pct_placeholder")),
              },
            },
            {
              name: "depositPayment",
              type: "relationship",
              relationTo: "payments",
              label: t("collections_fulfilment_purchase_orders_supplier_side_1_deposit_payment_label"),
              admin: {
                description: t("collections_fulfilment_purchase_orders_supplier_side_1_deposit_payment_description"),
                placeholder: words(
                  t("collections_fulfilment_purchase_orders_supplier_side_1_deposit_payment_placeholder"),
                ),
              },
            },
            {
              name: "balanceDue",
              type: "date",
              label: t("collections_fulfilment_purchase_orders_supplier_side_1_balance_due_label"),
              admin: {
                description: t("collections_fulfilment_purchase_orders_supplier_side_1_balance_due_description"),
              },
            },
          ],
        },
      ],
    },
    {
      name: "status",
      type: "select",
      required: true,
      defaultValue: "Draft",
      label: t("collections_fulfilment_purchase_orders_status_label"),
      options: labelled(PO_STATUS_AR),
      custom: tones({
        Draft: "neutral",
        "Awaiting approval": "warning",
        Confirmed: "info",
        Acknowledged: "info",
        "Deposit paid": "info",
        "Partially received": "warning",
        Received: "success",
        Billed: "success",
        Closed: "neutral",
        Cancelled: "neutral",
      }),
      admin: {
        position: "sidebar",
        description: t("collections_fulfilment_purchase_orders_status_description"),
        placeholder: words(t("collections_fulfilment_purchase_orders_status_placeholder")),
      },
    },
    computed(
      {
        name: "statusNote",
        type: "text",
        label: t("collections_fulfilment_purchase_orders_8_label"),
        admin: {
          description: t("collections_fulfilment_purchase_orders_8_description"),
        },
        custom: {
          toneWhen: [{ when: { recheckDone: { equals: true }, "recheck.ok": { equals: false } }, tone: "warning" }],
        },
      },
      "#backend.collections.fulfilment.purchaseOrdersStatusNote",
    ),
    computed(
      {
        name: "deposit",
        type: "group",
        label: t("collections_fulfilment_purchase_orders_9_label"),
        admin: {
          condition: "#frontend.collections.fulfilment.purchaseOrders9Condition",
          description: t("collections_fulfilment_purchase_orders_9_description"),
        },
        fields: [
          {
            name: "text",
            type: "text",
            label: t("collections_fulfilment_purchase_orders_9_text_label"),
            admin: {
              description: t("collections_fulfilment_purchase_orders_9_text_description"),
              placeholder: words(t("collections_fulfilment_purchase_orders_9_text_placeholder")),
            },
            custom: { href: "$row.deposit.href" },
          },
          {
            name: "note",
            type: "text",
            label: t("collections_fulfilment_purchase_orders_9_note_label"),
            admin: {
              description: t("collections_fulfilment_purchase_orders_9_note_description"),
              placeholder: words(t("collections_fulfilment_purchase_orders_9_note_placeholder")),
            },
            custom: {
              toneWhen: [
                { when: { "deposit.state": { in: ["Paid", "Approved"] } }, tone: "success" },
                { when: { "deposit.state": { equals: "Rejected" } }, tone: "error" },
                { when: { "deposit.state": { in: ["In approval", "Needs approval"] } }, tone: "warning" },
              ],
            },
          },
          {
            name: "state",
            type: "select",
            label: t("collections_fulfilment_purchase_orders_9_state_label"),
            options: labelled({
              Paid: "مدفوع",
              Approved: "معتمد",
              Rejected: "مرفوض",
              "In approval": "قيد الاعتماد",
              "Needs approval": "يحتاج إلى اعتماد",
            }),
            admin: {
              description: t("collections_fulfilment_purchase_orders_9_state_description"),
              placeholder: words(t("collections_fulfilment_purchase_orders_9_state_placeholder")),
            },
          },
          {
            name: "href",
            type: "text",
            label: t("collections_fulfilment_purchase_orders_9_href_label"),
            admin: {
              description: t("collections_fulfilment_purchase_orders_9_href_description"),
              placeholder: words(t("collections_fulfilment_purchase_orders_9_href_placeholder")),
            },
          },
        ],
      },
      "#backend.collections.fulfilment.purchaseOrdersDeposit",
    ),
    computed(
      {
        name: "payable",
        type: "group",
        label: t("collections_fulfilment_purchase_orders_10_label"),
        admin: {
          condition: "#frontend.collections.fulfilment.purchaseOrdersCondition",
          description: t("collections_fulfilment_purchase_orders_10_description"),
        },
        fields: [
          {
            name: "stage",
            type: "select",
            label: t("collections_fulfilment_purchase_orders_10_stage_label"),
            options: labelled({
              "Deposit to pay": "مقدّم مستحق الدفع",
              "Balance due": "رصيد مستحق",
              "Bill matched": "فاتورة مطابَقة",
              "Balance on delivery": "رصيد عند التسليم",
              "Awaiting bill": "بانتظار الفاتورة",
              "Bill on hold": "فاتورة معلّقة",
            } satisfies Record<(typeof PAYABLE_STAGES)[number], string>),
            admin: {
              description: t("collections_fulfilment_purchase_orders_10_stage_description"),
              placeholder: words(t("collections_fulfilment_purchase_orders_10_stage_placeholder")),
            },
            custom: tones({
              "Deposit to pay": "warning",
              "Balance due": "warning",
              "Bill matched": "neutral",
              "Balance on delivery": "neutral",
              "Awaiting bill": "neutral",
              "Bill on hold": "error",
            }),
          },
          {
            name: "currency",
            type: "text",
            label: t("collections_fulfilment_purchase_orders_10_currency_label"),
            admin: {
              description: t("collections_fulfilment_purchase_orders_10_currency_description"),
              placeholder: words(t("collections_fulfilment_purchase_orders_10_currency_placeholder")),
            },
          },
          {
            name: "total",
            type: "number",
            label: t("collections_fulfilment_purchase_orders_10_total_label"),
            admin: {
              description: t("collections_fulfilment_purchase_orders_10_total_description"),
              placeholder: words(t("collections_fulfilment_purchase_orders_10_total_placeholder")),
            },
            custom: formats.money("currency"),
          },
          {
            name: "paid",
            type: "number",
            label: t("collections_fulfilment_purchase_orders_10_paid_label"),
            admin: {
              description: t("collections_fulfilment_purchase_orders_10_paid_description"),
              placeholder: words(t("collections_fulfilment_purchase_orders_10_paid_placeholder")),
            },
            custom: formats.money("currency"),
          },
          {
            name: "balance",
            type: "number",
            label: t("collections_fulfilment_purchase_orders_10_balance_label"),
            admin: {
              description: t("collections_fulfilment_purchase_orders_10_balance_description"),
              placeholder: words(t("collections_fulfilment_purchase_orders_10_balance_placeholder")),
            },
            custom: formats.money("currency"),
          },
          {
            name: "balanceEgp",
            type: "number",
            label: t("collections_fulfilment_purchase_orders_10_balance_egp_label"),
            admin: {
              description: t("collections_fulfilment_purchase_orders_10_balance_egp_description"),
              placeholder: words(t("collections_fulfilment_purchase_orders_10_balance_egp_placeholder")),
            },
            custom: formats.money("EGP"),
          },
          {
            name: "due",
            type: "date",
            virtual: true,
            label: t("collections_fulfilment_purchase_orders_10_due_label"),
            admin: {
              description: t("collections_fulfilment_purchase_orders_10_due_description"),
            },
          },
          {
            name: "supplier",
            type: "text",
            label: t("collections_fulfilment_purchase_orders_10_supplier_label"),
            admin: {
              description: t("collections_fulfilment_purchase_orders_10_supplier_description"),
              placeholder: words(t("collections_fulfilment_purchase_orders_10_supplier_placeholder")),
            },
            custom: { href: link.doc("cases", "$row.case", "order") },
          },
          {
            name: "ref",
            type: "text",
            label: t("collections_fulfilment_purchase_orders_10_ref_label"),
            admin: {
              description: t("collections_fulfilment_purchase_orders_10_ref_description"),
              placeholder: words(t("collections_fulfilment_purchase_orders_10_ref_placeholder")),
            },
          },
          {
            name: "note",
            type: "text",
            label: t("collections_fulfilment_purchase_orders_10_note_label"),
            admin: {
              description: t("collections_fulfilment_purchase_orders_10_note_description"),
              placeholder: words(t("collections_fulfilment_purchase_orders_10_note_placeholder")),
            },
            custom: { toneWhen: [{ when: { "payable.stage": { equals: "Bill on hold" } }, tone: "error" }] },
          },
          {
            name: "next",
            type: "text",
            label: t("collections_fulfilment_purchase_orders_10_next_label"),
            admin: {
              description: t("collections_fulfilment_purchase_orders_10_next_description"),
              placeholder: words(t("collections_fulfilment_purchase_orders_10_next_placeholder")),
            },
          },
          {
            name: "requestable",
            type: "checkbox",
            label: t("collections_fulfilment_purchase_orders_10_requestable_label"),
            admin: {
              description: t("collections_fulfilment_purchase_orders_10_requestable_description"),
            },
          },
          {
            name: "summary",
            type: "text",
            label: t("collections_fulfilment_purchase_orders_10_summary_label"),
            admin: {
              description: t("collections_fulfilment_purchase_orders_10_summary_description"),
              placeholder: words(t("collections_fulfilment_purchase_orders_10_summary_placeholder")),
            },
          },
        ],
      },
      "#backend.collections.fulfilment.purchaseOrdersPayable",
    ),
  ],
};

export const SupplierBills: Config<CollectionConfig> = {
  slug: "supplier-bills",
  labels: {
    singular: t("collections_fulfilment_supplier_bills_labels_singular"),
    plural: t("collections_fulfilment_supplier_bills_labels_plural"),
  },
  custom: {
    actions: [
      {
        label: words(t("collections_fulfilment_supplier_bills_custom_actions_label")),
        when: { status: { not_in: ["Paid", "Cancelled", "Credit note"] } },
        roles: FINANCE_ROLES,
        call: { path: "/case-order/book-bill", body: { bill: "$row.id" } },
        confirm: {
          heading: words(t("collections_fulfilment_supplier_bills_custom_actions_confirm_heading")),
          text: words(t("collections_fulfilment_supplier_bills_custom_actions_confirm_text")),
          label: words(t("collections_fulfilment_supplier_bills_custom_actions_confirm_label")),
        },
        done: words(t("collections_fulfilment_supplier_bills_custom_actions_done")),
      },
    ],
  } satisfies CollectionSettings,
  admin: {
    useAsTitle: "billNumber",
    defaultColumns: ["billNumber", "supplier", "purchaseOrder", "amount", "status", "dueDate"],
    group: t("collections_fulfilment_supplier_bills_group"),
  },
  access: financeAccess,
  hooks: {
    beforeChange: [
      "#backend.collections.fulfilment.supplierBillsBeforeChange",
      "#backend.collections.fulfilment.supplierBillsBeforeChange2",
      "#backend.machines.supplierBillStatusMove",
    ],
  },
  fields: [
    {
      type: "row",
      fields: [
        {
          name: "billNumber",
          type: "text",
          required: true,
          validate: "#backend.collections.fulfilment.uniqueBillNumber",
          label: t("collections_fulfilment_supplier_bills_0_bill_number_label"),
          admin: {
            description: t("collections_fulfilment_supplier_bills_0_bill_number_description"),
            placeholder: words(t("collections_fulfilment_supplier_bills_0_bill_number_placeholder")),
          },
        },
        {
          name: "supplier",
          type: "relationship",
          relationTo: "suppliers",
          required: true,
          label: t("collections_fulfilment_supplier_bills_0_supplier_label"),
          admin: {
            description: t("collections_fulfilment_supplier_bills_0_supplier_description"),
            placeholder: words(t("collections_fulfilment_supplier_bills_0_supplier_placeholder")),
          },
        },
        {
          name: "purchaseOrder",
          type: "relationship",
          relationTo: "purchase-orders",
          label: t("collections_fulfilment_supplier_bills_0_purchase_order_label"),
          admin: {
            description: t("collections_fulfilment_supplier_bills_0_purchase_order_description"),
            placeholder: words(t("collections_fulfilment_supplier_bills_0_purchase_order_placeholder")),
          },
        },
        {
          name: "case",
          type: "relationship",
          relationTo: "cases",
          index: true,
          label: t("collections_fulfilment_supplier_bills_0_case_label"),
          admin: { readOnly: true, description: t("collections_fulfilment_supplier_bills_0_case_description") },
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
          access: { read: "#lib.collections.costVisible" },
          label: t("collections_fulfilment_supplier_bills_1_amount_label"),
          admin: {
            description: t("collections_fulfilment_supplier_bills_1_amount_description"),
            placeholder: words(t("collections_fulfilment_supplier_bills_1_amount_placeholder")),
          },
          custom: formats.money("currency"),
        },
        {
          name: "currency",
          type: "select",
          options: CURRENCIES,
          defaultValue: "EGP",
          label: t("collections_fulfilment_supplier_bills_1_currency_label"),
          admin: {
            description: t("collections_fulfilment_supplier_bills_1_currency_description"),
            placeholder: words(t("collections_fulfilment_supplier_bills_1_currency_placeholder")),
          },
        },
        {
          name: "vatAmount",
          type: "number",
          min: 0,
          label: t("collections_fulfilment_supplier_bills_1_vat_amount_label"),
          access: { read: "#lib.collections.costVisible" },
          admin: {
            description: t("collections_fulfilment_supplier_bills_1_vat_amount_description"),
            placeholder: words(t("collections_fulfilment_supplier_bills_1_vat_amount_placeholder")),
          },
        },
        {
          name: "dueDate",
          type: "date",
          label: t("collections_fulfilment_supplier_bills_1_due_date_label"),
          admin: {
            description: t("collections_fulfilment_supplier_bills_1_due_date_description"),
          },
        },
      ],
    },
    {
      name: "match",
      type: "array",
      label: t("collections_fulfilment_supplier_bills_match_label"),
      labels: {
        singular: t("collections_fulfilment_supplier_bills_match_labels_singular"),
        plural: t("collections_fulfilment_supplier_bills_match_labels_plural"),
      },
      admin: {
        description: t("collections_fulfilment_supplier_bills_match_description"),
      },
      custom: {
        about: t("collections_fulfilment_supplier_bills_match_custom_about"),
      },
      fields: [
        {
          type: "row",
          fields: [
            {
              name: "lineNo",
              type: "number",
              min: 1,
              label: t("collections_fulfilment_supplier_bills_match_line_no_label"),
              admin: {
                description: t("collections_fulfilment_supplier_bills_match_line_no_description"),
                placeholder: words(t("collections_fulfilment_supplier_bills_match_line_no_placeholder")),
              },
            },
            {
              name: "ordered",
              type: "number",
              min: 0,
              label: t("collections_fulfilment_supplier_bills_match_ordered_label"),
              admin: {
                description: t("collections_fulfilment_supplier_bills_match_ordered_description"),
                placeholder: words(t("collections_fulfilment_supplier_bills_match_ordered_placeholder")),
              },
            },
            {
              name: "received",
              type: "number",
              min: 0,
              label: t("collections_fulfilment_supplier_bills_match_received_label"),
              admin: {
                description: t("collections_fulfilment_supplier_bills_match_received_description"),
                placeholder: words(t("collections_fulfilment_supplier_bills_match_received_placeholder")),
              },
            },
            {
              name: "billed",
              type: "number",
              min: 0,
              label: t("collections_fulfilment_supplier_bills_match_billed_label"),
              admin: {
                description: t("collections_fulfilment_supplier_bills_match_billed_description"),
                placeholder: words(t("collections_fulfilment_supplier_bills_match_billed_placeholder")),
              },
            },
          ],
        },
      ],
    },
    computed(
      {
        name: "matchLines",
        type: "text",
        label: t("collections_fulfilment_supplier_bills_3_label"),
        admin: {
          description: t("collections_fulfilment_supplier_bills_3_description"),
        },
        custom: { toneWhen: [{ when: { status: { equals: "On hold" } }, tone: "error" }] },
      },
      "#backend.collections.fulfilment.supplierBillsMatchLines",
    ),
    computed(
      {
        name: "summary",
        type: "text",
        label: t("collections_fulfilment_supplier_bills_4_label"),
        admin: {
          condition: "#frontend.collections.fulfilment.supplierBillsCondition",
          description: t("collections_fulfilment_supplier_bills_4_description"),
        },
      },
      "#backend.collections.fulfilment.supplierBillsSummary",
    ),
    {
      name: "creditNote",
      type: "text",
      label: t("collections_fulfilment_supplier_bills_credit_note_label"),
      admin: {
        description: t("collections_fulfilment_supplier_bills_credit_note_description"),
        placeholder: words(t("collections_fulfilment_supplier_bills_credit_note_placeholder")),
      },
    },
    evidence("file", t("collections_fulfilment_supplier_bills_6"), {
      hint: t("collections_fulfilment_supplier_bills_6_hint"),
    }),
    {
      name: "status",
      type: "select",
      defaultValue: "Received",
      label: t("collections_fulfilment_supplier_bills_status_label"),
      options: labelled(BILL_STATUS_AR),
      custom: tones({
        Received: "info",
        Matched: "success",
        "On hold": "error",
        "Approved for payment": "success",
        Paid: "success",
        "Credit note": "neutral",
        Cancelled: "neutral",
      }),
      admin: {
        position: "sidebar",
        description: t("collections_fulfilment_supplier_bills_status_description"),
        placeholder: words(t("collections_fulfilment_supplier_bills_status_placeholder")),
      },
    },
    {
      name: "holdReason",
      type: "text",
      label: t("collections_fulfilment_supplier_bills_hold_reason_label"),
      admin: {
        position: "sidebar",
        readOnly: true,
        description: t("collections_fulfilment_supplier_bills_hold_reason_description"),
      },
      custom: { toneWhen: [{ when: { status: { equals: "On hold" } }, tone: "error" }] },
    },
  ],
};

export const Receipts: Config<CollectionConfig> = {
  slug: "receipts",
  labels: {
    singular: t("collections_fulfilment_receipts_labels_singular"),
    plural: t("collections_fulfilment_receipts_labels_plural"),
  },
  admin: {
    useAsTitle: "label",
    defaultColumns: ["label", "purchaseOrder", "received", "ordered", "qc"],
    group: t("collections_fulfilment_receipts_group"),
  },
  access: deskAccess,
  hooks: {
    beforeChange: ["#backend.collections.fulfilment.receiptsBeforeChange"],
    afterChange: ["#backend.collections.fulfilment.receiptsAfterChange"],
  },
  fields: [
    { name: "label", type: "text", label: t("collections_fulfilment_receipts_label_label"), admin: { hidden: true } },
    {
      type: "row",
      fields: [
        caseRef(true, {
          placeholder: CASE_PLACEHOLDER,
          hint: t("collections_fulfilment_receipts_1_0_hint"),
        }),
        {
          name: "purchaseOrder",
          type: "relationship",
          relationTo: "purchase-orders",
          required: true,
          label: t("collections_fulfilment_receipts_1_purchase_order_label"),
          admin: {
            description: t("collections_fulfilment_receipts_1_purchase_order_description"),
            placeholder: words(t("collections_fulfilment_receipts_1_purchase_order_placeholder")),
          },
        },
        {
          name: "lineNo",
          type: "number",
          min: 1,
          required: true,
          label: t("collections_fulfilment_receipts_1_line_no_label"),
          admin: {
            description: t("collections_fulfilment_receipts_1_line_no_description"),
            placeholder: words(t("collections_fulfilment_receipts_1_line_no_placeholder")),
          },
        },
      ],
    },
    {
      type: "row",
      fields: [
        {
          name: "ordered",
          type: "number",
          min: 0,
          required: true,
          label: t("collections_fulfilment_receipts_2_ordered_label"),
          admin: {
            description: t("collections_fulfilment_receipts_2_ordered_description"),
            placeholder: words(t("collections_fulfilment_receipts_2_ordered_placeholder")),
          },
        },
        {
          name: "received",
          type: "number",
          min: 0,
          required: true,
          label: t("collections_fulfilment_receipts_2_received_label"),
          admin: {
            description: t("collections_fulfilment_receipts_2_received_description"),
            placeholder: words(t("collections_fulfilment_receipts_2_received_placeholder")),
          },
        },
        {
          name: "shortfall",
          type: "number",
          min: 0,
          label: t("collections_fulfilment_receipts_2_shortfall_label"),
          admin: {
            readOnly: true,
            description: t("collections_fulfilment_receipts_2_shortfall_description"),
          },
          custom: { toneWhen: [{ when: { shortfall: { greater_than: 0 } }, tone: "warning" }] },
        },
        {
          name: "receivedAt",
          type: "date",
          label: t("collections_fulfilment_receipts_2_received_at_label"),
          admin: {
            description: t("collections_fulfilment_receipts_2_received_at_description"),
          },
        },
      ],
    },
    {
      type: "row",
      fields: [
        {
          name: "warehouse",
          type: "select",
          label: t("collections_fulfilment_receipts_3_warehouse_label"),
          options: [
            ...WAREHOUSE_OPTIONS,
            {
              value: "Direct to vessel",
              label: t("collections_fulfilment_receipts_3_warehouse_options_direct_to_vessel_label"),
            },
          ],
          admin: {
            description: t("collections_fulfilment_receipts_3_warehouse_description"),
            placeholder: words(t("collections_fulfilment_receipts_3_warehouse_placeholder")),
          },
        },
        {
          name: "lot",
          type: "text",
          label: t("collections_fulfilment_receipts_3_lot_label"),
          admin: {
            description: t("collections_fulfilment_receipts_3_lot_description"),
            placeholder: words(t("collections_fulfilment_receipts_3_lot_placeholder")),
          },
        },
        {
          name: "expiry",
          type: "date",
          label: t("collections_fulfilment_receipts_3_expiry_label"),
          admin: {
            description: t("collections_fulfilment_receipts_3_expiry_description"),
          },
        },
      ],
    },
    {
      type: "row",
      fields: [
        {
          name: "qc",
          type: "select",
          label: t("collections_fulfilment_receipts_4_qc_label"),
          options: labelled(QC_AR),
          defaultValue: "OK",
          admin: {
            description: t("collections_fulfilment_receipts_4_qc_description"),
            placeholder: words(t("collections_fulfilment_receipts_4_qc_placeholder")),
          },
          custom: tones({
            OK: "success",
            Short: "error",
            Damaged: "error",
            "Wrong item": "error",
            "Shelf life too short": "warning",
            "Certificate missing": "error",
          }),
        },
        {
          name: "claim",
          type: "text",
          localized: true,
          label: t("collections_fulfilment_receipts_4_claim_label"),
          admin: {
            description: t("collections_fulfilment_receipts_4_claim_description"),
            placeholder: words(t("collections_fulfilment_receipts_4_claim_placeholder")),
          },
        },
        {
          name: "backorderDate",
          type: "date",
          label: t("collections_fulfilment_receipts_4_backorder_date_label"),
          admin: {
            description: t("collections_fulfilment_receipts_4_backorder_date_description"),
          },
        },
      ],
    },
    {
      name: "certificates",
      type: "upload",
      relationTo: "media",
      hasMany: true,
      label: t("collections_fulfilment_receipts_certificates_label"),
      admin: {
        description: t("collections_fulfilment_receipts_certificates_description"),
      },
    },
    {
      type: "row",
      fields: [
        computed(
          {
            name: "item",
            type: "text",
            label: t("collections_fulfilment_receipts_6_0_label"),
            admin: { description: t("collections_fulfilment_receipts_6_0_description") },
          },
          "#backend.collections.fulfilment.receiptsItem",
        ),
        computed(
          {
            name: "from",
            type: "text",
            label: t("collections_fulfilment_receipts_6_1_label"),
            admin: { description: t("collections_fulfilment_receipts_6_1_description") },
          },
          "#backend.collections.fulfilment.receiptsFrom",
        ),
        computed(
          {
            name: "quantity",
            type: "text",
            label: t("collections_fulfilment_receipts_6_2_label"),
            admin: {
              description: t("collections_fulfilment_receipts_6_2_description"),
            },
            custom: { toneWhen: [{ when: { shortfall: { greater_than: 0 } }, tone: "warning" }] },
          },
          "#backend.collections.fulfilment.receiptsQuantity",
        ),
      ],
    },
    computed(
      {
        name: "backorder",
        type: "group",
        label: t("collections_fulfilment_receipts_7_label"),
        admin: {
          condition: "#frontend.collections.fulfilment.receiptsCondition",
          description: t("collections_fulfilment_receipts_7_description"),
        },
        fields: [
          {
            name: "followsIn",
            type: "text",
            label: t("collections_fulfilment_receipts_7_follows_in_label"),
            admin: {
              description: t("collections_fulfilment_receipts_7_follows_in_description"),
              placeholder: words(t("collections_fulfilment_receipts_7_follows_in_placeholder")),
            },
          },
          {
            name: "owner",
            type: "text",
            label: t("collections_fulfilment_receipts_7_owner_label"),
            admin: {
              description: t("collections_fulfilment_receipts_7_owner_description"),
              placeholder: words(t("collections_fulfilment_receipts_7_owner_placeholder")),
            },
          },
          {
            name: "risk",
            type: "select",
            label: t("collections_fulfilment_receipts_7_risk_label"),
            admin: {
              description: t("collections_fulfilment_receipts_7_risk_description"),
              placeholder: words(t("collections_fulfilment_receipts_7_risk_placeholder")),
            },
            options: labelled({
              "Arrives after the drop is packed": "يصل بعد تجهيز الشحنة",
              "In time for the drop": "في الموعد للشحنة",
            }),
            custom: tones({ "Arrives after the drop is packed": "error", "In time for the drop": "success" }),
          },
        ],
      },
      "#backend.collections.fulfilment.receiptsBackorder",
    ),
  ],
};

export const Deliveries: Config<CollectionConfig> = {
  slug: "deliveries",
  labels: {
    singular: t("collections_fulfilment_deliveries_labels_singular"),
    plural: t("collections_fulfilment_deliveries_labels_plural"),
  },
  admin: {
    useAsTitle: "number",
    defaultColumns: ["number", "case", "plannedAt", "status"],
    group: t("collections_fulfilment_deliveries_group"),
  },
  access: deskAccess,
  hooks: {
    beforeValidate: ["#backend.collections.fulfilment.deliveriesBeforeValidate"],
    beforeChange: ["#backend.collections.fulfilment.deliveriesBeforeChange"],
  },
  fields: [
    {
      type: "row",
      fields: [
        {
          name: "number",
          type: "text",
          unique: true,
          label: t("collections_fulfilment_deliveries_0_number_label"),
          admin: {
            readOnly: true,
            description: t("collections_fulfilment_deliveries_0_number_description"),
          },
        },
        caseRef(true, {
          placeholder: CASE_PLACEHOLDER,
          hint: t("collections_fulfilment_deliveries_0_1_hint"),
        }),
        {
          name: "consolidatedWith",
          type: "relationship",
          relationTo: "cases",
          hasMany: true,
          label: t("collections_fulfilment_deliveries_0_consolidated_with_label"),
          admin: {
            description: t("collections_fulfilment_deliveries_0_consolidated_with_description"),
            placeholder: words(t("collections_fulfilment_deliveries_0_consolidated_with_placeholder")),
          },
        },
      ],
    },
    {
      type: "row",
      fields: [
        {
          name: "plannedAt",
          type: "date",
          required: true,
          label: t("collections_fulfilment_deliveries_1_planned_at_label"),
          admin: {
            description: t("collections_fulfilment_deliveries_1_planned_at_description"),
            date: { pickerAppearance: "dayAndTime" },
          },
        },
        {
          name: "place",
          type: "text",
          required: true,
          localized: true,
          label: t("collections_fulfilment_deliveries_1_place_label"),
          admin: {
            description: t("collections_fulfilment_deliveries_1_place_description"),
            placeholder: words(t("collections_fulfilment_deliveries_1_place_placeholder")),
          },
        },
      ],
    },
    {
      name: "plan",
      type: "group",
      label: t("collections_fulfilment_deliveries_plan_label"),
      admin: {
        description: t("collections_fulfilment_deliveries_plan_description"),
      },
      fields: [
        {
          type: "row",
          fields: [
            {
              name: "vehicle",
              type: "text",
              localized: true,
              label: t("collections_fulfilment_deliveries_plan_0_vehicle_label"),
              admin: {
                description: t("collections_fulfilment_deliveries_plan_0_vehicle_description"),
                placeholder: words(t("collections_fulfilment_deliveries_plan_0_vehicle_placeholder")),
              },
            },
            {
              name: "boardingStaff",
              type: "text",
              label: t("collections_fulfilment_deliveries_plan_0_boarding_staff_label"),
              admin: {
                description: t("collections_fulfilment_deliveries_plan_0_boarding_staff_description"),
                placeholder: words(t("collections_fulfilment_deliveries_plan_0_boarding_staff_placeholder")),
              },
            },
            {
              name: "launch",
              type: "text",
              localized: true,
              label: t("collections_fulfilment_deliveries_plan_0_launch_label"),
              admin: {
                description: t("collections_fulfilment_deliveries_plan_0_launch_description"),
                placeholder: words(t("collections_fulfilment_deliveries_plan_0_launch_placeholder")),
              },
            },
          ],
        },
        {
          type: "row",
          fields: [
            {
              name: "readyAt",
              type: "date",
              label: t("collections_fulfilment_deliveries_plan_1_ready_at_label"),
              admin: {
                description: t("collections_fulfilment_deliveries_plan_1_ready_at_description"),
              },
            },
            {
              name: "clearance",
              type: "text",
              localized: true,
              label: t("collections_fulfilment_deliveries_plan_1_clearance_label"),
              admin: {
                description: t("collections_fulfilment_deliveries_plan_1_clearance_description"),
                placeholder: words(t("collections_fulfilment_deliveries_plan_1_clearance_placeholder")),
              },
            },
            {
              name: "coldChain",
              type: "checkbox",
              label: t("collections_fulfilment_deliveries_plan_1_cold_chain_label"),
              defaultValue: false,
              admin: {
                description: t("collections_fulfilment_deliveries_plan_1_cold_chain_description"),
              },
            },
          ],
        },
        {
          name: "temperatureLog",
          type: "array",
          label: t("collections_fulfilment_deliveries_plan_temperature_log_label"),
          admin: {
            condition: "#frontend.collections.fulfilment.deliveriesPlanTemperatureLogCondition",
            description: t("collections_fulfilment_deliveries_plan_temperature_log_description"),
          },
          fields: [
            {
              type: "row",
              fields: [
                {
                  name: "at",
                  type: "date",
                  label: t("collections_fulfilment_deliveries_plan_temperature_log_at_label"),
                  admin: { description: t("collections_fulfilment_deliveries_plan_temperature_log_at_description") },
                },
                {
                  name: "point",
                  type: "select",
                  label: t("collections_fulfilment_deliveries_plan_temperature_log_point_label"),
                  options: labelled({
                    Loading: "التحميل",
                    Base: "القاعدة",
                    "Boat transfer": "النقل بالقارب",
                    "On board": "على متن السفينة",
                  }),
                  admin: {
                    description: t("collections_fulfilment_deliveries_plan_temperature_log_point_description"),
                    placeholder: words(t("collections_fulfilment_deliveries_plan_temperature_log_point_placeholder")),
                  },
                },
                {
                  name: "celsius",
                  type: "number",
                  label: t("collections_fulfilment_deliveries_plan_temperature_log_celsius_label"),
                  admin: {
                    description: t("collections_fulfilment_deliveries_plan_temperature_log_celsius_description"),
                    placeholder: words(t("collections_fulfilment_deliveries_plan_temperature_log_celsius_placeholder")),
                  },
                },
              ],
            },
          ],
        },
      ],
    },
    {
      name: "lines",
      type: "array",
      label: t("collections_fulfilment_deliveries_lines_label"),
      admin: {
        description: t("collections_fulfilment_deliveries_lines_description"),
      },
      fields: [
        {
          type: "row",
          fields: [
            {
              name: "lineNo",
              type: "number",
              min: 1,
              required: true,
              label: t("collections_fulfilment_deliveries_lines_line_no_label"),
              admin: {
                description: t("collections_fulfilment_deliveries_lines_line_no_description"),
                placeholder: words(t("collections_fulfilment_deliveries_lines_line_no_placeholder")),
              },
            },
            {
              name: "qty",
              type: "number",
              min: 0,
              required: true,
              label: t("collections_fulfilment_deliveries_lines_qty_label"),
              admin: {
                description: t("collections_fulfilment_deliveries_lines_qty_description"),
                placeholder: words(t("collections_fulfilment_deliveries_lines_qty_placeholder")),
              },
            },
            {
              name: "lot",
              type: "text",
              label: t("collections_fulfilment_deliveries_lines_lot_label"),
              admin: {
                description: t("collections_fulfilment_deliveries_lines_lot_description"),
                placeholder: words(t("collections_fulfilment_deliveries_lines_lot_placeholder")),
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
          name: "dispatchedAt",
          type: "date",
          label: t("collections_fulfilment_deliveries_4_dispatched_at_label"),
          admin: {
            description: t("collections_fulfilment_deliveries_4_dispatched_at_description"),
          },
        },
        {
          name: "confirmedAt",
          type: "date",
          label: t("collections_fulfilment_deliveries_4_confirmed_at_label"),
          admin: {
            description: t("collections_fulfilment_deliveries_4_confirmed_at_description"),
          },
        },
        {
          name: "confirmedBy",
          type: "text",
          label: t("collections_fulfilment_deliveries_4_confirmed_by_label"),
          admin: {
            description: t("collections_fulfilment_deliveries_4_confirmed_by_description"),
            placeholder: words(t("collections_fulfilment_deliveries_4_confirmed_by_placeholder")),
          },
        },
      ],
    },
    evidence("proof", t("collections_fulfilment_deliveries_5"), {
      hint: t("collections_fulfilment_deliveries_5_hint"),
    }),
    {
      name: "shortages",
      type: "textarea",
      localized: true,
      label: t("collections_fulfilment_deliveries_shortages_label"),
      admin: {
        description: t("collections_fulfilment_deliveries_shortages_description"),
        placeholder: words(t("collections_fulfilment_deliveries_shortages_placeholder")),
      },
    },
    {
      name: "status",
      type: "select",
      required: true,
      defaultValue: "Planned",
      label: t("collections_fulfilment_deliveries_status_label"),
      options: labelled({
        Planned: "مخطط",
        Ready: "جاهز",
        Dispatched: "أُرسل",
        "Delivered — confirmed": "سُلّم — مؤكَّد",
        "Partially delivered": "سُلّم جزئيًا",
        Rescheduled: "أُعيدت جدولته",
        Cancelled: "ملغى",
      }),
      admin: {
        position: "sidebar",
        description: t("collections_fulfilment_deliveries_status_description"),
        placeholder: words(t("collections_fulfilment_deliveries_status_placeholder")),
      },
    },
  ],
};
