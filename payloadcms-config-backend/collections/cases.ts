import { t } from "../../lib/i18n.ts";
import type { CollectionConfig } from "payload";
import { TODAY, scalar, rowComputed, choices, computed, words } from "../../lib/collections.ts";
import type { Config } from "../../lib/config.ts";
import { statusStrip } from "../../payloadcms-config-frontend/widgets/breakdowns.ts";
import { formats, tones, type CollectionSettings, type OptionTone } from "saastemlycrm-design-system/contracts";
import { CASE_TYPES, CURRENCIES, PORT_OPTIONS, QUOTE_DECISION_OPTIONS, STORE_OPTIONS, UNIT_OPTIONS } from "./shared.ts";
import { caseDelivery } from "../../payloadcms-config-frontend/pages/case-delivery.ts";
import { caseOrder } from "../../payloadcms-config-frontend/pages/case-order.ts";
import { caseOverview } from "../../payloadcms-config-frontend/pages/case-overview.ts";
import { caseRfqs } from "../../payloadcms-config-frontend/pages/case-rfqs.ts";
import { caseCompare } from "../../payloadcms-config-frontend/pages/case-compare.ts";
import { casePricing } from "../../payloadcms-config-frontend/pages/case-pricing.ts";
import { caseProfit } from "../../payloadcms-config-frontend/pages/case-profit.ts";

const NOW = TODAY.toISOString();

export const bucketOf = (status: unknown): LineBucket => LINE_BUCKET[scalar(status) || "Not sourced"] ?? "noOffer";

export const LINE_BUCKET: Record<string, LineBucket> = {
  "Clarification needed": "blocked",
  "Not sourced": "noOffer",
  "Awaiting supplier": "waiting",
  "Awaiting customer acceptance": "waiting",
  "Ready to select": "ready",
  "Offer selected": "ready",
  "Split offer selected": "ready",
  Ordered: "ready",
  Received: "ready",
  Delivered: "ready",
  Invoiced: "ready",
  "Closed — not awarded": "closed",
};

export const STAGES = [
  "New",
  "Validating",
  "Sourcing",
  "Awaiting supplier",
  "Comparing offers",
  "Awaiting corrected offer",
  "Awaiting management approval",
  "Quotation submitted",
  "Awaiting customer decision",
  "Revision requested",
  "Won — PO mismatch",
  "Won — sales order confirmed",
  "Purchasing",
  "Delivering",
  "Delivered",
  "Invoiced — partially paid",
  "Customs clearance",
  "Held for vessel",
  "Closed — settled",
  "On hold",
  "Lost",
  "Expired",
];

export const STAGE_AR: Record<string, string> = {
  New: "جديد",
  Validating: "قيد التحقق",
  Sourcing: "قيد التوريد",
  "Awaiting supplier": "بانتظار المورّد",
  "Comparing offers": "مقارنة العروض",
  "Awaiting corrected offer": "بانتظار عرض مصحَّح",
  "Awaiting management approval": "بانتظار موافقة الإدارة",
  "Quotation submitted": "قُدّم عرض السعر",
  "Awaiting customer decision": "بانتظار قرار العميل",
  "Revision requested": "طُلبت مراجعة",
  "Won — PO mismatch": "فوز — عدم تطابق أمر الشراء",
  "Won — sales order confirmed": "فوز — تأكيد أمر البيع",
  Purchasing: "قيد الشراء",
  Delivering: "قيد التسليم",
  Delivered: "تم التسليم",
  "Invoiced — partially paid": "مفوتر — مدفوع جزئيًا",
  "Customs clearance": "التخليص الجمركي",
  "Held for vessel": "محتجز للسفينة",
  "Closed — settled": "مغلق — تمت التسوية",
  "On hold": "معلّق",
  Lost: "خسارة",
  Expired: "منتهي",
};
export const STAGE_OPTIONS = choices(STAGES, STAGE_AR);

export const WAITS = [
  "Awaiting supplier",
  "Awaiting corrected offer",
  "Awaiting internal approval",
  "Awaiting customer decision",
  "Awaiting delivery or payment",
];

export const WAIT_OPTIONS = choices(WAITS, {
  "Awaiting supplier": "بانتظار المورّد",
  "Awaiting corrected offer": "بانتظار عرض مصحَّح",
  "Awaiting internal approval": "بانتظار موافقة داخلية",
  "Awaiting customer decision": "بانتظار قرار العميل",
  "Awaiting delivery or payment": "بانتظار التسليم أو الدفع",
});

export type LineBucket = "ready" | "waiting" | "blocked" | "noOffer" | "closed";

const BUCKET_TONE: Record<LineBucket, OptionTone> = {
  ready: "success",
  waiting: "warning",
  blocked: "error",
  noOffer: "neutral",
  closed: "neutral",
};

const LINE_GAUGES = [
  ["waiting", t("collections_cases_line_gauges_0_1"), t("collections_cases_line_gauges_0_2"), "warning"],
  ["blocked", t("collections_cases_line_gauges_1_1"), t("collections_cases_line_gauges_1_2"), "error"],
  ["noOffer", t("collections_cases_line_gauges_2_1"), t("collections_cases_line_gauges_2_2"), "neutral"],
] as const;

const LINE_STATUSES = [
  "Clarification needed",
  "Not sourced",
  "Awaiting supplier",
  "Ready to select",
  "Awaiting customer acceptance",
  "Offer selected",
  "Split offer selected",
  "Ordered",
  "Received",
  "Delivered",
  "Invoiced",
  "Closed — not awarded",
];

const LINE_STATUS_OPTIONS = choices(LINE_STATUSES, {
  "Clarification needed": "يحتاج توضيحًا",
  "Not sourced": "لم يُورَّد",
  "Awaiting supplier": "بانتظار المورّد",
  "Ready to select": "جاهز للاختيار",
  "Awaiting customer acceptance": "بانتظار قبول العميل",
  "Offer selected": "اختير العرض",
  "Split offer selected": "اختير عرض مجزّأ",
  Ordered: "تم الطلب",
  Received: "تم الاستلام",
  Delivered: "تم التسليم",
  Invoiced: "مفوتر",
  "Closed — not awarded": "مغلق — لم يُرسَ",
});

export const Cases: Config<CollectionConfig> = {
  slug: "cases",
  labels: {
    singular: t("collections_cases_cases_labels_singular"),
    plural: t("collections_cases_cases_labels_plural"),
  },
  admin: {
    useAsTitle: "caseId",
    listSearchableFields: ["caseId", "vessel", "customerRef"],
    defaultColumns: ["caseId", "customer", "vessel", "stage", "deadline", "owner", "value"],
    group: t("collections_cases_cases_group"),
    description: t("collections_cases_cases_description"),
    components: {
      beforeList: [statusStrip("cases", "wait")],
      views: {
        edit: {
          overview: {
            Component: caseOverview,
            path: "/overview",
            tab: {
              label: words(t("collections_cases_cases_components_views_edit_overview_tab_label")),
              href: "/overview",
            },
          },
          rfqs: {
            Component: caseRfqs,
            path: "/rfqs",
            tab: { label: words(t("collections_cases_cases_components_views_edit_rfqs_tab_label")), href: "/rfqs" },
          },
          compare: {
            Component: caseCompare,
            path: "/compare",
            tab: {
              label: words(t("collections_cases_cases_components_views_edit_compare_tab_label")),
              href: "/compare",
            },
          },
          pricing: {
            Component: casePricing,
            path: "/pricing",
            tab: {
              label: words(t("collections_cases_cases_components_views_edit_pricing_tab_label")),
              href: "/pricing",
            },
          },
          order: {
            Component: caseOrder,
            path: "/order",
            tab: { label: words(t("collections_cases_cases_components_views_edit_order_tab_label")), href: "/order" },
          },
          delivery: {
            Component: caseDelivery,
            path: "/delivery",
            tab: {
              label: words(t("collections_cases_cases_components_views_edit_delivery_tab_label")),
              href: "/delivery",
            },
          },
          profit: {
            Component: caseProfit,
            path: "/profit",
            tab: { label: words(t("collections_cases_cases_components_views_edit_profit_tab_label")), href: "/profit" },
          },
        },
      },
    },
  },
  defaultSort: "deadline",
  custom: {
    list: { board: "wait", cardFields: ["customer", "vessel", "deadline", "owner"] },
    edit: {
      steps: {
        field: "stage",
        skip: [
          "Awaiting corrected offer",
          "Revision requested",
          "Won — PO mismatch",
          "Customs clearance",
          "Held for vessel",
          "On hold",
          "Lost",
          "Expired",
        ],
      },
    },
    actions: [
      {
        label: words(t("collections_cases_cases_custom_actions_label")),
        when: { canReassign: { equals: true } },
        call: { path: "/case-overview/$row.id/reassign" },
        confirm: {
          heading: words(t("collections_cases_cases_custom_actions_confirm_heading")),
          text: words(t("collections_cases_cases_custom_actions_confirm_text")),
          label: words(t("collections_cases_cases_custom_actions_confirm_label")),
        },
        fields: [
          {
            type: "select",
            name: "to",
            label: words(t("collections_cases_cases_custom_actions_to_label")),
            required: true,
            defaultValue: "$row.backup.id",
            options: "$row.handoverTeam" as never,
            admin: {
              description: words(t("collections_cases_cases_custom_actions_to_description")),
              placeholder: words(t("collections_cases_cases_custom_actions_to_placeholder")),
            },
          },
          {
            type: "textarea",
            name: "note",
            label: words(t("collections_cases_cases_custom_actions_note_label")),
            required: true,
            admin: {
              description: words(t("collections_cases_cases_custom_actions_note_description")),
              placeholder: words(t("collections_cases_cases_custom_actions_note_placeholder")),
              rows: 10,
            },
          },
        ],
        prefill: { when: "to", into: "note", from: "draft", call: { path: "/case-overview/$row.id/handover" } },
        assist: { field: "note", tools: "formal shorter proofread" },
        reply: true,
      },
    ],
  } satisfies CollectionSettings,
  access: {
    read: "#backend.collections.cases.casesAccessRead",
    create: "#backend.collections.cases.casesAccessCreate",
    update: "#backend.collections.cases.casesAccessUpdate",
    delete: "#backend.collections.cases.casesAccessDelete",
  },
  hooks: {
    beforeChange: ["#backend.collections.cases.casesBeforeChange", "#backend.machines.caseStageMove"],
    beforeValidate: ["#backend.collections.cases.casesBeforeValidate"],
    afterChange: ["#backend.collections.cases.casesAfterChange"],
  },
  endpoints: [
    {
      path: "/:id/summary",
      method: "get",
      handler: "#backend.collections.cases.casesEndpointsIdSummary",
    },
  ],
  fields: [
    {
      type: "tabs",
      tabs: [
        {
          label: t("collections_cases_cases_0_0_label"),
          fields: [
            {
              type: "row",
              fields: [
                {
                  name: "caseId",
                  type: "text",
                  label: t("collections_cases_cases_0_0_0_case_id_label"),
                  unique: true,
                  admin: {
                    readOnly: true,
                    description: t("collections_cases_cases_0_0_0_case_id_description"),
                  },
                },
                {
                  name: "customer",
                  type: "relationship",
                  label: t("collections_cases_cases_0_0_0_customer_label"),
                  relationTo: "customers",
                  required: true,
                  admin: {
                    description: t("collections_cases_cases_0_0_0_customer_description"),
                    placeholder: words(t("collections_cases_cases_0_0_0_customer_placeholder")),
                  },
                },
                {
                  name: "customerRef",
                  type: "text",
                  label: t("collections_cases_cases_0_0_0_customer_ref_label"),
                  admin: {
                    description: t("collections_cases_cases_0_0_0_customer_ref_description"),
                    placeholder: t("collections_cases_cases_0_0_0_customer_ref_placeholder"),
                  },
                },
              ],
            },
            {
              type: "row",
              fields: [
                {
                  name: "vessel",
                  type: "text",
                  label: t("collections_cases_cases_0_0_1_vessel_label"),
                  required: true,
                  admin: {
                    description: t("collections_cases_cases_0_0_1_vessel_description"),
                    placeholder: t("collections_cases_cases_0_0_1_vessel_placeholder"),
                  },
                },
                {
                  name: "vesselRecord",
                  type: "relationship",
                  relationTo: "vessels",
                  label: t("collections_cases_cases_0_0_1_vessel_record_label"),
                  admin: {
                    description: t("collections_cases_cases_0_0_1_vessel_record_description"),
                    placeholder: words(t("collections_cases_cases_0_0_1_vessel_record_placeholder")),
                  },
                },
                {
                  name: "port",
                  type: "select",
                  label: t("collections_cases_cases_0_0_1_port_label"),
                  options: PORT_OPTIONS,
                  admin: {
                    description: t("collections_cases_cases_0_0_1_port_description"),
                    placeholder: words(t("collections_cases_cases_0_0_1_port_placeholder")),
                  },
                },
              ],
            },
            {
              type: "row",
              fields: [
                {
                  name: "eta",
                  type: "date",
                  label: t("collections_cases_cases_0_0_2_eta_label"),
                  admin: {
                    date: { pickerAppearance: "dayAndTime" },
                    description: t("collections_cases_cases_0_0_2_eta_description"),
                  },
                },
                {
                  name: "deadline",
                  type: "date",
                  required: true,
                  label: t("collections_cases_cases_0_0_2_deadline_label"),
                  admin: {
                    description: t("collections_cases_cases_0_0_2_deadline_description"),
                  },
                },
                {
                  name: "currency",
                  type: "select",
                  options: CURRENCIES,
                  defaultValue: "USD",
                  label: t("collections_cases_cases_0_0_2_currency_label"),
                  admin: {
                    description: t("collections_cases_cases_0_0_2_currency_description"),
                    placeholder: words(t("collections_cases_cases_0_0_2_currency_placeholder")),
                  },
                },
              ],
            },
            {
              name: "agent",
              type: "text",
              label: t("collections_cases_cases_0_0_agent_label"),
              admin: {
                description: t("collections_cases_cases_0_0_agent_description"),
                placeholder: t("collections_cases_cases_0_0_agent_placeholder"),
              },
            },
            {
              name: "nextAction",
              type: "text",
              localized: true,
              label: t("collections_cases_cases_0_0_next_action_label"),
              required: true,
              admin: {
                description: t("collections_cases_cases_0_0_next_action_description"),
                placeholder: t("collections_cases_cases_0_0_next_action_placeholder"),
              },
            },
            {
              name: "blocker",
              type: "text",
              label: t("collections_cases_cases_0_0_blocker_label"),
              localized: true,
              custom: { toneWhen: [{ when: { tone: { equals: "danger" } }, tone: "error" }] },
              admin: {
                description: t("collections_cases_cases_0_0_blocker_description"),
                placeholder: t("collections_cases_cases_0_0_blocker_placeholder"),
              },
            },
            {
              name: "handoverNote",
              type: "textarea",
              label: t("collections_cases_cases_0_0_handover_note_label"),
              localized: true,
              admin: {
                description: t("collections_cases_cases_0_0_handover_note_description"),
                placeholder: t("collections_cases_cases_0_0_handover_note_placeholder"),
              },
            },
          ],
        },
        {
          label: t("collections_cases_cases_0_1_label"),
          fields: [
            {
              name: "items",
              type: "array",
              label: t("collections_cases_cases_0_1_items_label"),
              labels: {
                singular: t("collections_cases_cases_0_1_items_labels_singular"),
                plural: t("collections_cases_cases_0_1_items_labels_plural"),
              },
              admin: {
                description: t("collections_cases_cases_0_1_items_description"),
              },
              fields: [
                {
                  type: "row",
                  fields: [
                    {
                      name: "lineNo",
                      type: "number",
                      required: true,
                      min: 1,
                      label: t("collections_cases_cases_0_1_items_0_line_no_label"),
                      admin: {
                        description: t("collections_cases_cases_0_1_items_0_line_no_description"),
                        placeholder: t("collections_cases_cases_0_1_items_0_line_no_placeholder"),
                      },
                    },
                    {
                      name: "description",
                      type: "text",
                      label: t("collections_cases_cases_0_1_items_0_description_label"),
                      localized: true,
                      required: true,
                      admin: {
                        description: t("collections_cases_cases_0_1_items_0_description_description"),
                        placeholder: t("collections_cases_cases_0_1_items_0_description_placeholder"),
                      },
                    },
                  ],
                },
                {
                  type: "row",
                  fields: [
                    {
                      name: "product",
                      type: "relationship",
                      label: t("collections_cases_cases_0_1_items_1_product_label"),
                      relationTo: "products",
                      admin: {
                        description: t("collections_cases_cases_0_1_items_1_product_description"),
                        placeholder: words(t("collections_cases_cases_0_1_items_1_product_placeholder")),
                      },
                    },
                    {
                      name: "brand",
                      type: "text",
                      label: t("collections_cases_cases_0_1_items_1_brand_label"),
                      admin: {
                        description: t("collections_cases_cases_0_1_items_1_brand_description"),
                        placeholder: t("collections_cases_cases_0_1_items_1_brand_placeholder"),
                      },
                    },
                    {
                      name: "exactBrand",
                      type: "checkbox",
                      label: t("collections_cases_cases_0_1_items_1_exact_brand_label"),
                      defaultValue: false,
                      admin: {
                        description: t("collections_cases_cases_0_1_items_1_exact_brand_description"),
                      },
                    },
                  ],
                },
                {
                  type: "row",
                  fields: [
                    {
                      name: "model",
                      type: "text",
                      label: t("collections_cases_cases_0_1_items_2_model_label"),
                      admin: {
                        description: t("collections_cases_cases_0_1_items_2_model_description"),
                        placeholder: t("collections_cases_cases_0_1_items_2_model_placeholder"),
                      },
                    },
                    {
                      name: "partNo",
                      type: "text",
                      label: t("collections_cases_cases_0_1_items_2_part_no_label"),
                      admin: {
                        description: t("collections_cases_cases_0_1_items_2_part_no_description"),
                        placeholder: t("collections_cases_cases_0_1_items_2_part_no_placeholder"),
                      },
                    },
                    {
                      name: "impa",
                      type: "text",
                      label: t("collections_cases_cases_0_1_items_2_impa_label"),
                      admin: {
                        description: t("collections_cases_cases_0_1_items_2_impa_description"),
                        placeholder: t("collections_cases_cases_0_1_items_2_impa_placeholder"),
                      },
                    },
                    {
                      name: "issa",
                      type: "text",
                      label: t("collections_cases_cases_0_1_items_2_issa_label"),
                      admin: {
                        description: t("collections_cases_cases_0_1_items_2_issa_description"),
                        placeholder: t("collections_cases_cases_0_1_items_2_issa_placeholder"),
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
                      label: t("collections_cases_cases_0_1_items_3_qty_label"),
                      required: true,
                      min: 0,
                      admin: {
                        description: t("collections_cases_cases_0_1_items_3_qty_description"),
                        placeholder: t("collections_cases_cases_0_1_items_3_qty_placeholder"),
                      },
                    },
                    {
                      name: "unit",
                      type: "select",
                      label: t("collections_cases_cases_0_1_items_3_unit_label"),
                      options: UNIT_OPTIONS,
                      required: true,
                      admin: {
                        description: t("collections_cases_cases_0_1_items_3_unit_description"),
                        placeholder: words(t("collections_cases_cases_0_1_items_3_unit_placeholder")),
                      },
                    },
                    {
                      name: "packSize",
                      type: "number",
                      min: 0,
                      label: t("collections_cases_cases_0_1_items_3_pack_size_label"),
                      defaultValue: 1,
                      admin: {
                        description: t("collections_cases_cases_0_1_items_3_pack_size_description"),
                        placeholder: t("collections_cases_cases_0_1_items_3_pack_size_placeholder"),
                      },
                    },
                    {
                      name: "store",
                      type: "select",
                      label: t("collections_cases_cases_0_1_items_3_store_label"),
                      options: STORE_OPTIONS,
                      admin: {
                        description: t("collections_cases_cases_0_1_items_3_store_description"),
                        placeholder: words(t("collections_cases_cases_0_1_items_3_store_placeholder")),
                      },
                    },
                  ],
                },
                {
                  name: "certificates",
                  type: "text",
                  label: t("collections_cases_cases_0_1_items_certificates_label"),
                  admin: {
                    description: t("collections_cases_cases_0_1_items_certificates_description"),
                    placeholder: t("collections_cases_cases_0_1_items_certificates_placeholder"),
                  },
                },
                {
                  type: "row",
                  fields: [
                    {
                      name: "status",
                      type: "select",
                      label: t("collections_cases_cases_0_1_items_5_status_label"),
                      options: LINE_STATUS_OPTIONS,
                      defaultValue: "Not sourced",
                      custom: {
                        ...tones(Object.fromEntries(LINE_STATUSES.map((s) => [s, BUCKET_TONE[bucketOf(s)]]))),
                        about: t("collections_cases_cases_0_1_items_5_status_custom_about"),
                      },
                      admin: {
                        description: t("collections_cases_cases_0_1_items_5_status_description"),
                        placeholder: words(t("collections_cases_cases_0_1_items_5_status_placeholder")),
                      },
                    },
                    {
                      name: "confidence",
                      type: "number",
                      min: 0,
                      max: 1,
                      label: t("collections_cases_cases_0_1_items_5_confidence_label"),
                      admin: {
                        readOnly: true,
                        description: t("collections_cases_cases_0_1_items_5_confidence_description"),
                      },
                    },
                    rowComputed(
                      {
                        name: "aiRead",
                        type: "number",
                        label: t("collections_cases_cases_0_1_items_5_2_label"),
                        admin: {
                          description: t("collections_cases_cases_0_1_items_5_2_description"),
                        },
                        custom: {
                          ...formats.percent(0),
                          toneWhen: [{ when: { aiRead: { less_than: 85 } }, tone: "warning" }],
                        },
                      },
                      "#backend.collections.cases.casesItemsAiRead",
                    ),
                  ],
                },
                {
                  name: "missing",
                  type: "text",
                  localized: true,
                  label: t("collections_cases_cases_0_1_items_missing_label"),
                  admin: {
                    description: t("collections_cases_cases_0_1_items_missing_description"),
                    placeholder: t("collections_cases_cases_0_1_items_missing_placeholder"),
                  },
                },
                {
                  name: "originalText",
                  type: "textarea",
                  label: t("collections_cases_cases_0_1_items_original_text_label"),
                  admin: {
                    readOnly: true,
                    description: t("collections_cases_cases_0_1_items_original_text_description"),
                  },
                },
                {
                  name: "selection",
                  type: "group",
                  label: t("collections_cases_cases_0_1_items_selection_label"),
                  admin: {
                    description: t("collections_cases_cases_0_1_items_selection_description"),
                  },
                  fields: [
                    {
                      name: "offers",
                      type: "relationship",
                      label: t("collections_cases_cases_0_1_items_selection_offers_label"),
                      relationTo: "offers",
                      hasMany: true,
                      admin: {
                        description: t("collections_cases_cases_0_1_items_selection_offers_description"),
                        placeholder: words(t("collections_cases_cases_0_1_items_selection_offers_placeholder")),
                      },
                    },
                    {
                      name: "splitQty",
                      type: "array",
                      label: t("collections_cases_cases_0_1_items_selection_split_qty_label"),
                      labels: {
                        singular: t("collections_cases_cases_0_1_items_selection_split_qty_labels_singular"),
                        plural: t("collections_cases_cases_0_1_items_selection_split_qty_labels_plural"),
                      },
                      admin: {
                        description: t("collections_cases_cases_0_1_items_selection_split_qty_description"),
                      },
                      fields: [
                        {
                          type: "row",
                          fields: [
                            {
                              name: "offer",
                              type: "relationship",
                              label: t("collections_cases_cases_0_1_items_selection_split_qty_offer_label"),
                              relationTo: "offers",
                              required: true,
                              admin: {
                                description: t(
                                  "collections_cases_cases_0_1_items_selection_split_qty_offer_description",
                                ),
                                placeholder: words(
                                  t("collections_cases_cases_0_1_items_selection_split_qty_offer_placeholder"),
                                ),
                              },
                            },
                            {
                              name: "qty",
                              type: "number",
                              label: t("collections_cases_cases_0_1_items_selection_split_qty_qty_label"),
                              min: 0,
                              required: true,
                              admin: {
                                description: t("collections_cases_cases_0_1_items_selection_split_qty_qty_description"),
                                placeholder: t("collections_cases_cases_0_1_items_selection_split_qty_qty_placeholder"),
                              },
                            },
                          ],
                        },
                      ],
                    },
                    {
                      name: "reason",
                      type: "textarea",
                      label: t("collections_cases_cases_0_1_items_selection_reason_label"),
                      localized: true,
                      admin: {
                        description: t("collections_cases_cases_0_1_items_selection_reason_description"),
                        placeholder: t("collections_cases_cases_0_1_items_selection_reason_placeholder"),
                      },
                    },
                    {
                      name: "marginPct",
                      type: "number",
                      min: -50,
                      max: 90,
                      label: t("collections_cases_cases_0_1_items_selection_margin_pct_label"),
                      access: { read: "#lib.collections.costVisible" },
                      admin: {
                        description: t("collections_cases_cases_0_1_items_selection_margin_pct_description"),
                        placeholder: t("collections_cases_cases_0_1_items_selection_margin_pct_placeholder"),
                      },
                    },
                    {
                      type: "row",
                      fields: [
                        {
                          name: "customerAccepted",
                          type: "checkbox",
                          label: t("collections_cases_cases_0_1_items_selection_4_customer_accepted_label"),
                          defaultValue: false,
                          admin: {
                            description: t(
                              "collections_cases_cases_0_1_items_selection_4_customer_accepted_description",
                            ),
                          },
                        },
                        {
                          name: "acceptanceEvidence",
                          type: "upload",
                          label: t("collections_cases_cases_0_1_items_selection_4_acceptance_evidence_label"),
                          relationTo: "media",
                          admin: {
                            description: t(
                              "collections_cases_cases_0_1_items_selection_4_acceptance_evidence_description",
                            ),
                          },
                        },
                      ],
                    },
                  ],
                },
              ],
            },
            {
              name: "clarifications",
              type: "array",
              label: t("collections_cases_cases_0_1_clarifications_label"),
              labels: {
                singular: t("collections_cases_cases_0_1_clarifications_labels_singular"),
                plural: t("collections_cases_cases_0_1_clarifications_labels_plural"),
              },
              admin: {
                description: t("collections_cases_cases_0_1_clarifications_description"),
              },
              fields: [
                {
                  type: "row",
                  fields: [
                    {
                      name: "lineNo",
                      type: "number",
                      min: 1,
                      label: t("collections_cases_cases_0_1_clarifications_0_line_no_label"),
                      admin: {
                        description: t("collections_cases_cases_0_1_clarifications_0_line_no_description"),
                        placeholder: t("collections_cases_cases_0_1_clarifications_0_line_no_placeholder"),
                      },
                    },
                    {
                      name: "to",
                      type: "select",
                      label: t("collections_cases_cases_0_1_clarifications_0_to_label"),
                      options: [
                        {
                          value: "Customer",
                          label: t("collections_cases_cases_0_1_clarifications_0_to_options_customer_label"),
                        },
                        {
                          value: "Supplier",
                          label: t("collections_cases_cases_0_1_clarifications_0_to_options_supplier_label"),
                        },
                        {
                          value: "Internal",
                          label: t("collections_cases_cases_0_1_clarifications_0_to_options_internal_label"),
                        },
                      ],
                      defaultValue: "Customer",
                      admin: {
                        description: t("collections_cases_cases_0_1_clarifications_0_to_description"),
                        placeholder: words(t("collections_cases_cases_0_1_clarifications_0_to_placeholder")),
                      },
                    },
                    {
                      name: "via",
                      type: "select",
                      label: t("collections_cases_cases_0_1_clarifications_0_via_label"),
                      options: [
                        {
                          value: "Email",
                          label: t("collections_cases_cases_0_1_clarifications_0_via_options_email_label"),
                        },
                        {
                          value: "Phone",
                          label: t("collections_cases_cases_0_1_clarifications_0_via_options_phone_label"),
                        },
                        {
                          value: "WhatsApp",
                          label: t("collections_cases_cases_0_1_clarifications_0_via_options_whats_app_label"),
                        },
                        {
                          value: "Supplier question",
                          label: t("collections_cases_cases_0_1_clarifications_0_via_options_supplier_question_label"),
                        },
                      ],
                      admin: {
                        description: t("collections_cases_cases_0_1_clarifications_0_via_description"),
                        placeholder: words(t("collections_cases_cases_0_1_clarifications_0_via_placeholder")),
                      },
                    },
                  ],
                },
                {
                  name: "question",
                  type: "textarea",
                  label: t("collections_cases_cases_0_1_clarifications_question_label"),
                  localized: true,
                  required: true,
                  admin: {
                    description: t("collections_cases_cases_0_1_clarifications_question_description"),
                    placeholder: t("collections_cases_cases_0_1_clarifications_question_placeholder"),
                  },
                },
                {
                  type: "row",
                  fields: [
                    {
                      name: "askedAt",
                      type: "date",
                      label: t("collections_cases_cases_0_1_clarifications_2_asked_at_label"),
                      admin: { description: t("collections_cases_cases_0_1_clarifications_2_asked_at_description") },
                    },
                    {
                      name: "askedBy",
                      type: "relationship",
                      label: t("collections_cases_cases_0_1_clarifications_2_asked_by_label"),
                      relationTo: "users",
                      admin: {
                        description: t("collections_cases_cases_0_1_clarifications_2_asked_by_description"),
                        placeholder: words(t("collections_cases_cases_0_1_clarifications_2_asked_by_placeholder")),
                      },
                    },
                  ],
                },
                {
                  name: "answer",
                  type: "textarea",
                  label: t("collections_cases_cases_0_1_clarifications_answer_label"),
                  localized: true,
                  admin: {
                    description: t("collections_cases_cases_0_1_clarifications_answer_description"),
                    placeholder: t("collections_cases_cases_0_1_clarifications_answer_placeholder"),
                  },
                },
                {
                  name: "answeredAt",
                  type: "date",
                  label: t("collections_cases_cases_0_1_clarifications_answered_at_label"),
                  admin: { description: t("collections_cases_cases_0_1_clarifications_answered_at_description") },
                },
                rowComputed(
                  {
                    name: "reply",
                    type: "text",
                    label: t("collections_cases_cases_0_1_clarifications_5_label"),
                    admin: {
                      description: t("collections_cases_cases_0_1_clarifications_5_description"),
                    },
                    custom: { toneWhen: [{ when: { answer: { exists: false } }, tone: "warning" }] },
                  },
                  "#backend.collections.cases.casesClarificationsReply",
                ),
              ],
            },
          ],
        },
        {
          label: t("collections_cases_cases_0_2_label"),
          fields: [
            {
              name: "lines",
              type: "group",
              label: t("collections_cases_cases_0_2_lines_label"),
              admin: {
                description: t("collections_cases_cases_0_2_lines_description"),
              },
              fields: [
                {
                  type: "row",
                  fields: [
                    {
                      name: "ready",
                      type: "number",
                      label: t("collections_cases_cases_0_2_lines_ready_label"),
                      defaultValue: 0,
                      min: 0,
                      admin: {
                        description: t("collections_cases_cases_0_2_lines_ready_description"),
                        placeholder: t("collections_cases_cases_0_2_lines_ready_placeholder"),
                      },
                    },
                    {
                      name: "waiting",
                      type: "number",
                      label: t("collections_cases_cases_0_2_lines_waiting_label"),
                      defaultValue: 0,
                      min: 0,
                      admin: {
                        description: t("collections_cases_cases_0_2_lines_waiting_description"),
                        placeholder: t("collections_cases_cases_0_2_lines_waiting_placeholder"),
                      },
                    },
                    {
                      name: "blocked",
                      type: "number",
                      label: t("collections_cases_cases_0_2_lines_blocked_label"),
                      defaultValue: 0,
                      min: 0,
                      admin: {
                        description: t("collections_cases_cases_0_2_lines_blocked_description"),
                        placeholder: t("collections_cases_cases_0_2_lines_blocked_placeholder"),
                      },
                    },
                    {
                      name: "noOffer",
                      type: "number",
                      label: t("collections_cases_cases_0_2_lines_no_offer_label"),
                      defaultValue: 0,
                      min: 0,
                      admin: {
                        description: t("collections_cases_cases_0_2_lines_no_offer_description"),
                        placeholder: t("collections_cases_cases_0_2_lines_no_offer_placeholder"),
                      },
                    },
                  ],
                },
              ],
            },
            {
              name: "quoteLines",
              type: "array",
              label: t("collections_cases_cases_0_2_quote_lines_label"),
              labels: {
                singular: t("collections_cases_cases_0_2_quote_lines_labels_singular"),
                plural: t("collections_cases_cases_0_2_quote_lines_labels_plural"),
              },
              admin: { description: t("collections_cases_cases_0_2_quote_lines_description") },
              fields: [
                {
                  name: "description",
                  type: "text",
                  label: t("collections_cases_cases_0_2_quote_lines_description_label"),
                  localized: true,
                  required: true,
                  admin: {
                    description: t("collections_cases_cases_0_2_quote_lines_description_description"),
                    placeholder: t("collections_cases_cases_0_2_quote_lines_description_placeholder"),
                  },
                },
                {
                  type: "row",
                  fields: [
                    {
                      name: "qty",
                      type: "number",
                      label: t("collections_cases_cases_0_2_quote_lines_1_qty_label"),
                      min: 0,
                      admin: {
                        description: t("collections_cases_cases_0_2_quote_lines_1_qty_description"),
                        placeholder: t("collections_cases_cases_0_2_quote_lines_1_qty_placeholder"),
                      },
                    },
                    {
                      name: "unit",
                      type: "select",
                      label: t("collections_cases_cases_0_2_quote_lines_1_unit_label"),
                      options: [
                        { value: "pcs", label: t("collections_cases_cases_0_2_quote_lines_1_unit_options_pcs_label") },
                        { value: "kg", label: t("collections_cases_cases_0_2_quote_lines_1_unit_options_kg_label") },
                        { value: "ltr", label: t("collections_cases_cases_0_2_quote_lines_1_unit_options_ltr_label") },
                        { value: "set", label: t("collections_cases_cases_0_2_quote_lines_1_unit_options_set_label") },
                        {
                          value: "roll",
                          label: t("collections_cases_cases_0_2_quote_lines_1_unit_options_roll_label"),
                        },
                      ],
                      admin: {
                        description: t("collections_cases_cases_0_2_quote_lines_1_unit_description"),
                        placeholder: words(t("collections_cases_cases_0_2_quote_lines_1_unit_placeholder")),
                      },
                    },
                    {
                      name: "unitPrice",
                      type: "number",
                      label: t("collections_cases_cases_0_2_quote_lines_1_unit_price_label"),
                      min: 0,
                      admin: {
                        description: t("collections_cases_cases_0_2_quote_lines_1_unit_price_description"),
                        placeholder: t("collections_cases_cases_0_2_quote_lines_1_unit_price_placeholder"),
                      },
                    },
                  ],
                },
                {
                  name: "supplier",
                  type: "relationship",
                  label: t("collections_cases_cases_0_2_quote_lines_supplier_label"),
                  relationTo: "suppliers",
                  admin: {
                    description: t("collections_cases_cases_0_2_quote_lines_supplier_description"),
                    placeholder: words(t("collections_cases_cases_0_2_quote_lines_supplier_placeholder")),
                  },
                },
              ],
            },
          ],
        },
        {
          label: t("collections_cases_cases_0_3_label"),
          fields: [
            {
              name: "pricing",
              type: "group",
              label: t("collections_cases_cases_0_3_pricing_label"),
              access: { read: "#lib.collections.costVisible" },
              admin: {
                description: t("collections_cases_cases_0_3_pricing_description"),
              },
              fields: [
                {
                  type: "row",
                  fields: [
                    {
                      name: "allocation",
                      type: "select",
                      label: t("collections_cases_cases_0_3_pricing_0_allocation_label"),
                      defaultValue: "value",
                      options: [
                        {
                          label: t("collections_cases_cases_0_3_pricing_0_allocation_options_value_label"),
                          value: "value",
                        },
                        {
                          label: t("collections_cases_cases_0_3_pricing_0_allocation_options_qty_label"),
                          value: "qty",
                        },
                        {
                          label: t("collections_cases_cases_0_3_pricing_0_allocation_options_lines_label"),
                          value: "lines",
                        },
                      ],
                      admin: {
                        description: t("collections_cases_cases_0_3_pricing_0_allocation_description"),
                        placeholder: words(t("collections_cases_cases_0_3_pricing_0_allocation_placeholder")),
                      },
                    },
                    {
                      name: "discountPct",
                      type: "number",
                      label: t("collections_cases_cases_0_3_pricing_0_discount_pct_label"),
                      min: 0,
                      max: 50,
                      defaultValue: 0,
                      admin: {
                        description: t("collections_cases_cases_0_3_pricing_0_discount_pct_description"),
                        placeholder: t("collections_cases_cases_0_3_pricing_0_discount_pct_placeholder"),
                      },
                    },
                    {
                      name: "fxRateUSD",
                      type: "number",
                      label: t("collections_cases_cases_0_3_pricing_0_fx_rate_usd_label"),
                      min: 0,
                      admin: {
                        readOnly: true,
                        description: t("collections_cases_cases_0_3_pricing_0_fx_rate_usd_description"),
                      },
                    },
                  ],
                },
                {
                  name: "charges",
                  type: "array",
                  label: t("collections_cases_cases_0_3_pricing_charges_label"),
                  labels: {
                    singular: t("collections_cases_cases_0_3_pricing_charges_labels_singular"),
                    plural: t("collections_cases_cases_0_3_pricing_charges_labels_plural"),
                  },
                  admin: {
                    description: t("collections_cases_cases_0_3_pricing_charges_description"),
                  },
                  fields: [
                    {
                      type: "row",
                      fields: [
                        {
                          name: "label",
                          type: "text",
                          label: t("collections_cases_cases_0_3_pricing_charges_label_label"),
                          localized: true,
                          required: true,
                          admin: {
                            description: t("collections_cases_cases_0_3_pricing_charges_label_description"),
                            placeholder: t("collections_cases_cases_0_3_pricing_charges_label_placeholder"),
                          },
                        },
                        {
                          name: "amountEGP",
                          type: "number",
                          min: 0,
                          label: t("collections_cases_cases_0_3_pricing_charges_amount_egp_label"),
                          admin: {
                            description: t("collections_cases_cases_0_3_pricing_charges_amount_egp_description"),
                            placeholder: t("collections_cases_cases_0_3_pricing_charges_amount_egp_placeholder"),
                          },
                        },
                        {
                          name: "status",
                          type: "select",
                          label: t("collections_cases_cases_0_3_pricing_charges_status_label"),
                          options: [
                            {
                              value: "Estimate",
                              label: t("collections_cases_cases_0_3_pricing_charges_status_options_estimate_label"),
                            },
                            {
                              value: "Confirmed",
                              label: t("collections_cases_cases_0_3_pricing_charges_status_options_confirmed_label"),
                            },
                            {
                              value: "Not applicable",
                              label: t(
                                "collections_cases_cases_0_3_pricing_charges_status_options_not_applicable_label",
                              ),
                            },
                          ],
                          defaultValue: "Estimate",
                          admin: {
                            description: t("collections_cases_cases_0_3_pricing_charges_status_description"),
                            placeholder: words(t("collections_cases_cases_0_3_pricing_charges_status_placeholder")),
                          },
                        },
                        {
                          name: "actualEGP",
                          type: "number",
                          min: 0,
                          label: t("collections_cases_cases_0_3_pricing_charges_actual_egp_label"),
                          admin: {
                            description: t("collections_cases_cases_0_3_pricing_charges_actual_egp_description"),
                            placeholder: t("collections_cases_cases_0_3_pricing_charges_actual_egp_placeholder"),
                          },
                        },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: t("collections_cases_cases_0_4_label"),
          fields: [
            {
              name: "service",
              type: "group",
              label: t("collections_cases_cases_0_4_service_label"),
              admin: {
                condition: "#frontend.collections.cases.casesServiceCondition",
                description: t("collections_cases_cases_0_4_service_description"),
              },
              fields: [
                {
                  type: "row",
                  fields: [
                    {
                      name: "awb",
                      type: "text",
                      label: t("collections_cases_cases_0_4_service_0_awb_label"),
                      admin: {
                        description: t("collections_cases_cases_0_4_service_0_awb_description"),
                        placeholder: t("collections_cases_cases_0_4_service_0_awb_placeholder"),
                      },
                    },
                    {
                      name: "carrier",
                      type: "text",
                      label: t("collections_cases_cases_0_4_service_0_carrier_label"),
                      admin: {
                        description: t("collections_cases_cases_0_4_service_0_carrier_description"),
                        placeholder: t("collections_cases_cases_0_4_service_0_carrier_placeholder"),
                      },
                    },
                    {
                      name: "arrival",
                      type: "date",
                      label: t("collections_cases_cases_0_4_service_0_arrival_label"),
                      admin: {
                        description: t("collections_cases_cases_0_4_service_0_arrival_description"),
                      },
                    },
                  ],
                },
                {
                  type: "row",
                  fields: [
                    {
                      name: "customsDeclaration",
                      type: "text",
                      label: t("collections_cases_cases_0_4_service_1_customs_declaration_label"),
                      admin: {
                        description: t("collections_cases_cases_0_4_service_1_customs_declaration_description"),
                        placeholder: t("collections_cases_cases_0_4_service_1_customs_declaration_placeholder"),
                      },
                    },
                    {
                      name: "customsStatus",
                      type: "select",
                      label: t("collections_cases_cases_0_4_service_1_customs_status_label"),
                      options: [
                        {
                          value: "Documents pending",
                          label: t(
                            "collections_cases_cases_0_4_service_1_customs_status_options_documents_pending_label",
                          ),
                        },
                        {
                          value: "Submitted",
                          label: t("collections_cases_cases_0_4_service_1_customs_status_options_submitted_label"),
                        },
                        {
                          value: "Released",
                          label: t("collections_cases_cases_0_4_service_1_customs_status_options_released_label"),
                        },
                        {
                          value: "Held by customs",
                          label: t(
                            "collections_cases_cases_0_4_service_1_customs_status_options_held_by_customs_label",
                          ),
                        },
                      ],
                      admin: {
                        description: t("collections_cases_cases_0_4_service_1_customs_status_description"),
                        placeholder: words(t("collections_cases_cases_0_4_service_1_customs_status_placeholder")),
                      },
                    },
                    {
                      name: "releasedAt",
                      type: "date",
                      label: t("collections_cases_cases_0_4_service_1_released_at_label"),
                      admin: {
                        description: t("collections_cases_cases_0_4_service_1_released_at_description"),
                      },
                    },
                  ],
                },
                {
                  name: "consolidateWith",
                  type: "relationship",
                  relationTo: "cases",
                  label: t("collections_cases_cases_0_4_service_consolidate_with_label"),
                  admin: {
                    description: t("collections_cases_cases_0_4_service_consolidate_with_description"),
                    placeholder: words(t("collections_cases_cases_0_4_service_consolidate_with_placeholder")),
                  },
                },
                {
                  name: "fees",
                  type: "array",
                  label: t("collections_cases_cases_0_4_service_fees_label"),
                  admin: {
                    description: t("collections_cases_cases_0_4_service_fees_description"),
                  },
                  fields: [
                    {
                      type: "row",
                      fields: [
                        {
                          name: "label",
                          type: "text",
                          label: t("collections_cases_cases_0_4_service_fees_label_label"),
                          localized: true,
                          required: true,
                          admin: {
                            description: t("collections_cases_cases_0_4_service_fees_label_description"),
                            placeholder: t("collections_cases_cases_0_4_service_fees_label_placeholder"),
                          },
                        },
                        {
                          name: "amountUSD",
                          type: "number",
                          label: t("collections_cases_cases_0_4_service_fees_amount_usd_label"),
                          min: 0,
                          admin: {
                            description: t("collections_cases_cases_0_4_service_fees_amount_usd_description"),
                            placeholder: t("collections_cases_cases_0_4_service_fees_amount_usd_placeholder"),
                          },
                        },
                        {
                          name: "atCost",
                          type: "checkbox",
                          label: t("collections_cases_cases_0_4_service_fees_at_cost_label"),
                          defaultValue: false,
                          admin: {
                            description: t("collections_cases_cases_0_4_service_fees_at_cost_description"),
                          },
                        },
                      ],
                    },
                  ],
                },
              ],
            },
            {
              name: "held",
              type: "group",
              label: t("collections_cases_cases_0_4_held_label"),
              admin: {
                condition: "#frontend.collections.cases.casesHeldCondition",
                description: t("collections_cases_cases_0_4_held_description"),
              },
              fields: [
                {
                  type: "row",
                  fields: [
                    {
                      name: "location",
                      type: "text",
                      label: t("collections_cases_cases_0_4_held_location_label"),
                      admin: {
                        description: t("collections_cases_cases_0_4_held_location_description"),
                        placeholder: t("collections_cases_cases_0_4_held_location_placeholder"),
                      },
                    },
                    {
                      name: "receivedAt",
                      type: "date",
                      label: t("collections_cases_cases_0_4_held_received_at_label"),
                      admin: {
                        description: t("collections_cases_cases_0_4_held_received_at_description"),
                      },
                    },
                    {
                      name: "freeDays",
                      type: "number",
                      label: t("collections_cases_cases_0_4_held_free_days_label"),
                      min: 0,
                      defaultValue: 14,
                      admin: {
                        description: t("collections_cases_cases_0_4_held_free_days_description"),
                        placeholder: t("collections_cases_cases_0_4_held_free_days_placeholder"),
                      },
                    },
                    {
                      name: "dailyChargeUSD",
                      type: "number",
                      label: t("collections_cases_cases_0_4_held_daily_charge_usd_label"),
                      min: 0,
                      defaultValue: 5,
                      admin: {
                        description: t("collections_cases_cases_0_4_held_daily_charge_usd_description"),
                        placeholder: t("collections_cases_cases_0_4_held_daily_charge_usd_placeholder"),
                      },
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
    {
      name: "caseType",
      type: "select",
      label: t("collections_cases_cases_case_type_label"),
      options: CASE_TYPES,
      defaultValue: "rfq",
      admin: {
        position: "sidebar",
        description: t("collections_cases_cases_case_type_description"),
        placeholder: words(t("collections_cases_cases_case_type_placeholder")),
      },
    },
    {
      name: "stage",
      type: "select",
      label: t("collections_cases_cases_stage_label"),
      required: true,
      defaultValue: "New",
      options: STAGE_OPTIONS,
      custom: tones({
        New: "info",
        Validating: "info",
        Sourcing: "info",
        "Awaiting supplier": "warning",
        "Comparing offers": "info",
        "Awaiting corrected offer": "warning",
        "Awaiting management approval": "warning",
        "Quotation submitted": "info",
        "Awaiting customer decision": "warning",
        "Revision requested": "warning",
        "Won — PO mismatch": "error",
        "Won — sales order confirmed": "success",
        Purchasing: "info",
        Delivering: "info",
        Delivered: "success",
        "Invoiced — partially paid": "warning",
        "Customs clearance": "info",
        "Held for vessel": "warning",
        "Closed — settled": "success",
        "On hold": "error",
        Lost: "neutral",
        Expired: "neutral",
      }),
      admin: {
        position: "sidebar",
        description: t("collections_cases_cases_stage_description"),
        placeholder: words(t("collections_cases_cases_stage_placeholder")),
      },
    },
    {
      name: "decision",
      type: "select",
      label: t("collections_cases_cases_decision_label"),
      options: QUOTE_DECISION_OPTIONS,
      admin: {
        position: "sidebar",
        description: t("collections_cases_cases_decision_description"),
        placeholder: words(t("collections_cases_cases_decision_placeholder")),
      },
    },
    {
      name: "wait",
      type: "select",
      label: t("collections_cases_cases_wait_label"),
      options: WAIT_OPTIONS,
      custom: tones({
        "Awaiting supplier": "warning",
        "Awaiting corrected offer": "warning",
        "Awaiting internal approval": "warning",
        "Awaiting customer decision": "info",
        "Awaiting delivery or payment": "info",
      }),
      admin: {
        position: "sidebar",
        description: t("collections_cases_cases_wait_description"),
        placeholder: words(t("collections_cases_cases_wait_placeholder")),
      },
    },
    {
      name: "tone",
      type: "select",
      label: t("collections_cases_cases_tone_label"),
      defaultValue: "info",
      options: [
        { label: t("collections_cases_cases_tone_options_danger_label"), value: "danger" },
        { label: t("collections_cases_cases_tone_options_warn_label"), value: "warn" },
        { label: t("collections_cases_cases_tone_options_info_label"), value: "info" },
        { label: t("collections_cases_cases_tone_options_ok_label"), value: "ok" },
        { label: t("collections_cases_cases_tone_options_neutral_label"), value: "neutral" },
      ],
      custom: tones({ danger: "error", warn: "warning", info: "info", ok: "success", neutral: "neutral" }),
      admin: {
        position: "sidebar",
        description: t("collections_cases_cases_tone_description"),
        placeholder: words(t("collections_cases_cases_tone_placeholder")),
      },
    },
    {
      name: "riskRank",
      type: "number",
      label: t("collections_cases_cases_risk_rank_label"),
      admin: {
        hidden: true,
        readOnly: true,
        description: t("collections_cases_cases_risk_rank_description"),
      },
    },
    {
      name: "owner",
      type: "relationship",
      label: t("collections_cases_cases_owner_label"),
      relationTo: "users",
      required: true,
      admin: {
        position: "sidebar",
        description: t("collections_cases_cases_owner_description"),
        placeholder: words(t("collections_cases_cases_owner_placeholder")),
      },
    },
    {
      name: "backup",
      type: "relationship",
      label: t("collections_cases_cases_backup_label"),
      relationTo: "users",
      admin: {
        position: "sidebar",
        description: t("collections_cases_cases_backup_description"),
        placeholder: words(t("collections_cases_cases_backup_placeholder")),
      },
    },
    {
      name: "value",
      type: "number",
      label: t("collections_cases_cases_value_label"),
      min: 0,
      custom: formats.money("USD"),
      access: { read: "#lib.collections.costVisible" },
      admin: {
        position: "sidebar",
        description: t("collections_cases_cases_value_description"),
        placeholder: t("collections_cases_cases_value_placeholder"),
      },
    },
    {
      name: "urgent",
      type: "checkbox",
      label: t("collections_cases_cases_urgent_label"),
      defaultValue: false,
      admin: {
        position: "sidebar",
        description: t("collections_cases_cases_urgent_description"),
      },
    },
    {
      name: "lostReason",
      type: "text",
      label: t("collections_cases_cases_lost_reason_label"),
      localized: true,
      admin: {
        position: "sidebar",
        condition: "#frontend.collections.cases.casesLostReasonCondition",
        description: t("collections_cases_cases_lost_reason_description"),
        placeholder: t("collections_cases_cases_lost_reason_placeholder"),
      },
    },
    {
      name: "sourceMessage",
      type: "relationship",
      label: t("collections_cases_cases_source_message_label"),
      relationTo: "intake-messages",
      admin: {
        position: "sidebar",
        readOnly: true,
        description: t("collections_cases_cases_source_message_description"),
      },
    },
    {
      name: "closedAt",
      type: "date",
      label: t("collections_cases_cases_closed_at_label"),
      admin: {
        position: "sidebar",
        readOnly: true,
        description: t("collections_cases_cases_closed_at_description"),
      },
    },
    computed(
      {
        name: "due",
        type: "text",
        label: t("collections_cases_cases_14_label"),
        custom: { toneWhen: [{ when: { deadline: { less_than: NOW } }, tone: "error" }] },
        admin: {
          position: "sidebar",
          description: t("collections_cases_cases_14_description"),
        },
      },
      "#backend.collections.cases.casesDue",
    ),
    computed(
      {
        name: "vesselPort",
        type: "text",
        label: t("collections_cases_cases_15_label"),
        admin: {
          condition: "#frontend.collections.cases.casesCondition",
          description: t("collections_cases_cases_15_description"),
        },
      },
      "#backend.collections.cases.casesVesselPort",
    ),
    computed(
      {
        name: "lineCount",
        type: "group",
        label: t("collections_cases_cases_16_label"),
        admin: {
          condition: "#frontend.collections.cases.cases16Condition",
          description: t("collections_cases_cases_16_description"),
        },
        fields: [
          {
            name: "total",
            type: "number",
            label: t("collections_cases_cases_16_total_label"),
            admin: {
              description: t("collections_cases_cases_16_total_description"),
              placeholder: t("collections_cases_cases_16_total_placeholder"),
            },
          },
          {
            name: "ready",
            type: "number",
            label: t("collections_cases_cases_16_ready_label"),
            admin: {
              description: t("collections_cases_cases_16_ready_description"),
              placeholder: t("collections_cases_cases_16_ready_placeholder"),
            },
            custom: {
              gauge: { max: "lineCount.total" },
              toneWhen: [
                { when: { "lineCount.blocked": { greater_than: 0 } }, tone: "warning" },
                { when: {}, tone: "success" },
              ],
            },
          },
          ...LINE_GAUGES.map(([name, label, description, tone]) => ({
            name,
            type: "number" as const,
            label,
            admin: { description, placeholder: t("collections_cases_cases_16_2_placeholder") },
            custom: { gauge: { max: "lineCount.total" }, toneWhen: [{ when: {}, tone }] },
          })),
          {
            name: "readyPct",
            type: "number",
            label: t("collections_cases_cases_16_ready_pct_label"),
            admin: {
              description: t("collections_cases_cases_16_ready_pct_description"),
              placeholder: t("collections_cases_cases_16_ready_pct_placeholder"),
            },
            custom: formats.percent(0),
          },
        ],
      },
      "#backend.collections.cases.casesLineCount",
    ),
    computed(
      {
        name: "lineNote",
        type: "text",
        label: t("collections_cases_cases_17_label"),
        admin: {
          condition: "#frontend.collections.cases.cases17Condition",
          description: t("collections_cases_cases_17_description"),
        },
      },
      "#backend.collections.cases.casesLineNote",
    ),
    computed(
      {
        name: "flag",
        type: "select",
        label: t("collections_cases_cases_18_label"),
        options: [{ value: "Urgent", label: t("collections_cases_cases_18_options_urgent_label") }],
        custom: tones({ Urgent: "error" }),
        admin: {
          condition: "#frontend.collections.cases.cases18Condition",
          description: t("collections_cases_cases_18_description"),
        },
      },
      "#backend.collections.cases.casesFlag",
    ),
    computed(
      {
        name: "canReassign",
        type: "checkbox",
        label: t("collections_cases_cases_19_label"),
        admin: {
          condition: "#frontend.collections.cases.cases19Condition",
          description: t("collections_cases_cases_19_description"),
        },
      },
      "#backend.collections.cases.casesCanReassign",
    ),
    computed(
      {
        name: "handoverTeam",
        type: "json",
        label: t("collections_cases_cases_20_label"),
        admin: {
          condition: "#frontend.collections.cases.cases20Condition",
          description: t("collections_cases_cases_20_description"),
        },
      },
      "#backend.collections.cases.casesHandoverTeam",
    ),
    {
      name: "replyArrivals",
      type: "json",
      label: t("collections_cases_cases_reply_arrivals_label"),
      admin: {
        hidden: true,
        description: t("collections_cases_cases_reply_arrivals_description"),
      },
    },
    {
      name: "rfqDrafts",
      type: "json",
      label: t("collections_cases_cases_rfq_drafts_label"),
      admin: {
        hidden: true,
        description: t("collections_cases_cases_rfq_drafts_description"),
      },
    },
  ],
};
