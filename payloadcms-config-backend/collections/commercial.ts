import * as link from "../../payloadcms-config-frontend/links.ts";
import { t } from "../../lib/i18n.ts";
import type { CollectionConfig } from "payload";
import { IS_TEMP_MOCK, TempMockError } from "saastemlycrm-design-system/env";
import { APPROVAL_STATUS_AR, CASE_PLACEHOLDER, labelled } from "./fulfilment.ts";
import type { Config } from "../../lib/config.ts";
import { CURRENCIES, QUOTE_DECISION_OPTIONS, ROLES, UNIT_OPTIONS, caseRef, deskAccess, evidence } from "./shared.ts";
import { computed, words } from "../../lib/collections.ts";
import { formats, tones, type CollectionSettings } from "saastemlycrm-design-system/contracts";
import { quotePreview } from "../../payloadcms-config-frontend/pages/quote-preview.ts";

export const FINAL_APPROVAL = ["Approved", "Rejected"];

export const decide = (decision: "Approve" | "Reject") => ({
  path: "/commercial/approvals/$row.id/decide",
  body: { decision },
});

export function bankChangeSupplierHref(): string {
  if (IS_TEMP_MOCK) {
    return link.doc("suppliers", "S3");
  } else {
    throw new TempMockError(
      'the bank-detail-change approval\'s "Supplier record" action opens supplier S3 whatever the request: link the approval to its supplier and open that one',
    );
  }
}

export const QUOTE_STATUS_AR: Record<string, string> = {
  Draft: "مسودة",
  "Awaiting approval": "بانتظار الاعتماد",
  Approved: "معتمد",
  Returned: "مُعاد",
  Submitted: "مُرسَل",
  Superseded: "مستبدَل",
};
const QUOTE_STATUSES = labelled(QUOTE_STATUS_AR);
const QUOTE_TONES = tones({
  Draft: "neutral",
  "Awaiting approval": "warning",
  Approved: "success",
  Returned: "error",
  Submitted: "info",
  Superseded: "neutral",
});

const COST_ROLES = ROLES.map((r) => r.value).filter((r) => r !== "sales");

export const Quotations: Config<CollectionConfig> = {
  slug: "quotations",
  labels: {
    singular: t("collections_commercial_quotations_labels_singular"),
    plural: t("collections_commercial_quotations_labels_plural"),
  },
  custom: {
    edit: { steps: { field: "status", skip: ["Returned", "Superseded"] } },
    actions: [
      {
        label: words(t("collections_commercial_quotations_custom_actions_label")),
        roles: COST_ROLES,
        href: link.doc("cases", "$row.case", "pricing"),
      },
    ],
  } satisfies CollectionSettings,
  admin: {
    useAsTitle: "number",
    defaultColumns: ["number", "case", "version", "status", "decision", "totalExVat", "currency", "validUntil"],
    group: t("collections_commercial_quotations_group"),
    components: {
      views: {
        edit: {
          preview: {
            Component: quotePreview,
            path: "/preview",
            tab: { label: "Preview & send", href: "/preview" },
          },
        },
      },
    },
  },
  access: deskAccess,
  hooks: {
    beforeValidate: ["#backend.collections.commercial.quotationsBeforeValidate"],
    beforeChange: ["#backend.collections.commercial.quotationsBeforeChange"],
    afterChange: ["#backend.collections.commercial.quotationsAfterChange"],
  },
  fields: [
    {
      type: "row",
      fields: [
        {
          name: "number",
          type: "text",
          unique: true,
          label: t("collections_commercial_quotations_0_number_label"),
          admin: {
            readOnly: true,
            description: t("collections_commercial_quotations_0_number_description"),
          },
          custom: {
            about: t("collections_commercial_quotations_0_number_custom_about"),
          },
        },
        caseRef(true, {
          hint: t("collections_commercial_quotations_0_1_hint"),
          placeholder: CASE_PLACEHOLDER,
        }),
        {
          name: "version",
          type: "number",
          min: 1,
          label: t("collections_commercial_quotations_0_version_label"),
          admin: {
            readOnly: true,
            description: t("collections_commercial_quotations_0_version_description"),
          },
        },
        {
          name: "previousVersion",
          type: "relationship",
          relationTo: "quotations",
          label: t("collections_commercial_quotations_0_previous_version_label"),
          admin: {
            description: t("collections_commercial_quotations_0_previous_version_description"),
            placeholder: words(t("collections_commercial_quotations_0_previous_version_placeholder")),
          },
        },
      ],
    },
    {
      name: "lines",
      type: "array",
      label: t("collections_commercial_quotations_lines_label"),
      labels: {
        singular: t("collections_commercial_quotations_lines_labels_singular"),
        plural: t("collections_commercial_quotations_lines_labels_plural"),
      },
      admin: {
        description: t("collections_commercial_quotations_lines_description"),
      },
      fields: [
        {
          type: "row",
          fields: [
            {
              name: "lineNo",
              type: "number",
              min: 1,
              label: t("collections_commercial_quotations_lines_0_line_no_label"),
              admin: {
                description: t("collections_commercial_quotations_lines_0_line_no_description"),
                placeholder: words(t("collections_commercial_quotations_lines_0_line_no_placeholder")),
              },
            },
            {
              name: "partNo",
              type: "text",
              label: t("collections_commercial_quotations_lines_0_part_no_label"),
              admin: {
                description: t("collections_commercial_quotations_lines_0_part_no_description"),
                placeholder: words(t("collections_commercial_quotations_lines_0_part_no_placeholder")),
              },
            },
            {
              name: "description",
              type: "text",
              required: true,
              localized: true,
              label: t("collections_commercial_quotations_lines_0_description_label"),
              admin: {
                description: t("collections_commercial_quotations_lines_0_description_description"),
                placeholder: words(t("collections_commercial_quotations_lines_0_description_placeholder")),
              },
            },
          ],
        },
        {
          type: "row",
          fields: [
            {
              name: "unit",
              type: "select",
              options: UNIT_OPTIONS,
              label: t("collections_commercial_quotations_lines_1_unit_label"),
              admin: {
                description: t("collections_commercial_quotations_lines_1_unit_description"),
                placeholder: words(t("collections_commercial_quotations_lines_1_unit_placeholder")),
              },
            },
            {
              name: "qty",
              type: "number",
              min: 0,
              required: true,
              label: t("collections_commercial_quotations_lines_1_qty_label"),
              admin: {
                description: t("collections_commercial_quotations_lines_1_qty_description"),
                placeholder: words(t("collections_commercial_quotations_lines_1_qty_placeholder")),
              },
            },
            {
              name: "unitPrice",
              type: "number",
              min: 0,
              required: true,
              label: t("collections_commercial_quotations_lines_1_unit_price_label"),
              admin: {
                description: t("collections_commercial_quotations_lines_1_unit_price_description"),
                placeholder: words(t("collections_commercial_quotations_lines_1_unit_price_placeholder")),
              },
            },
            {
              name: "lead",
              type: "text",
              defaultValue: "On arrival",
              localized: true,
              label: t("collections_commercial_quotations_lines_1_lead_label"),
              admin: {
                description: t("collections_commercial_quotations_lines_1_lead_description"),
                placeholder: words(t("collections_commercial_quotations_lines_1_lead_placeholder")),
              },
            },
          ],
        },
        {
          name: "alternative",
          type: "checkbox",
          label: t("collections_commercial_quotations_lines_alternative_label"),
          defaultValue: false,
          admin: {
            description: t("collections_commercial_quotations_lines_alternative_description"),
          },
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
          label: t("collections_commercial_quotations_2_currency_label"),
          admin: {
            description: t("collections_commercial_quotations_2_currency_description"),
            placeholder: words(t("collections_commercial_quotations_2_currency_placeholder")),
          },
        },
        {
          name: "fxRate",
          type: "number",
          min: 0,
          label: t("collections_commercial_quotations_2_fx_rate_label"),
          admin: {
            description: t("collections_commercial_quotations_2_fx_rate_description"),
            placeholder: words(t("collections_commercial_quotations_2_fx_rate_placeholder")),
          },
        },
        {
          name: "discountPct",
          type: "number",
          min: 0,
          max: 50,
          defaultValue: 0,
          label: t("collections_commercial_quotations_2_discount_pct_label"),
          admin: {
            description: t("collections_commercial_quotations_2_discount_pct_description"),
            placeholder: words(t("collections_commercial_quotations_2_discount_pct_placeholder")),
          },
        },
        {
          name: "totalExVat",
          type: "number",
          min: 0,
          label: t("collections_commercial_quotations_2_total_ex_vat_label"),
          admin: {
            readOnly: true,
            description: t("collections_commercial_quotations_2_total_ex_vat_description"),
          },
          custom: formats.money("currency", { decimals: 2 }),
        },
      ],
    },
    {
      name: "internal",
      type: "group",
      label: t("collections_commercial_quotations_internal_label"),
      admin: {
        description: t("collections_commercial_quotations_internal_description"),
      },
      access: { read: "#lib.collections.costVisible" },
      fields: [
        {
          type: "row",
          fields: [
            {
              name: "landedCostEGP",
              type: "number",
              min: 0,
              label: t("collections_commercial_quotations_internal_0_landed_cost_egp_label"),
              admin: {
                description: t("collections_commercial_quotations_internal_0_landed_cost_egp_description"),
                placeholder: words(t("collections_commercial_quotations_internal_0_landed_cost_egp_placeholder")),
              },
              custom: formats.money("EGP"),
            },
            {
              name: "grossProfitEGP",
              type: "number",
              label: t("collections_commercial_quotations_internal_0_gross_profit_egp_label"),
              admin: {
                description: t("collections_commercial_quotations_internal_0_gross_profit_egp_description"),
                placeholder: words(t("collections_commercial_quotations_internal_0_gross_profit_egp_placeholder")),
              },
              custom: formats.money("EGP"),
            },
            {
              name: "marginPct",
              type: "number",
              label: t("collections_commercial_quotations_internal_0_margin_pct_label"),
              admin: {
                description: t("collections_commercial_quotations_internal_0_margin_pct_description"),
                placeholder: words(t("collections_commercial_quotations_internal_0_margin_pct_placeholder")),
              },
              custom: {
                about: t("collections_commercial_quotations_internal_0_margin_pct_custom_about"),
                ...formats.percent(),
                toneWhen: [
                  { when: { "internal.belowMinimum": { equals: true } }, tone: "warning" },
                  { when: { "internal.marginPct": { exists: true } }, tone: "success" },
                ],
              },
            },
          ],
        },
        {
          name: "exceptions",
          type: "textarea",
          localized: true,
          label: t("collections_commercial_quotations_internal_exceptions_label"),
          admin: {
            description: t("collections_commercial_quotations_internal_exceptions_description"),
            placeholder: words(t("collections_commercial_quotations_internal_exceptions_placeholder")),
          },
          custom: {
            about: t("collections_commercial_quotations_internal_exceptions_custom_about"),
          },
        },
        {
          type: "row",
          fields: [
            computed(
              {
                name: "minMarginPct",
                type: "number",
                label: t("collections_commercial_quotations_internal_2_0_label"),
                admin: {
                  description: t("collections_commercial_quotations_internal_2_0_description"),
                },
                custom: formats.percent(0),
              },
              "#backend.collections.commercial.quotationsInternalMinMarginPct",
            ),
            computed(
              {
                name: "belowMinimum",
                type: "checkbox",
                label: t("collections_commercial_quotations_internal_2_1_label"),
                admin: {
                  description: t("collections_commercial_quotations_internal_2_1_description"),
                },
              },
              "#backend.collections.commercial.quotationsInternalBelowMinimum",
            ),
          ],
        },
      ],
    },
    {
      type: "row",
      fields: [
        {
          name: "validUntil",
          type: "date",
          label: t("collections_commercial_quotations_4_valid_until_label"),
          admin: {
            description: t("collections_commercial_quotations_4_valid_until_description"),
          },
        },
        {
          name: "paymentTerms",
          type: "text",
          defaultValue: "90 days from invoice date",
          localized: true,
          label: t("collections_commercial_quotations_4_payment_terms_label"),
          admin: {
            description: t("collections_commercial_quotations_4_payment_terms_description"),
            placeholder: words(t("collections_commercial_quotations_4_payment_terms_placeholder")),
          },
        },
        {
          name: "deliveryTerms",
          type: "text",
          localized: true,
          label: t("collections_commercial_quotations_4_delivery_terms_label"),
          admin: {
            description: t("collections_commercial_quotations_4_delivery_terms_description"),
            placeholder: words(t("collections_commercial_quotations_4_delivery_terms_placeholder")),
          },
        },
      ],
    },
    {
      name: "remarks",
      type: "textarea",
      localized: true,
      label: t("collections_commercial_quotations_remarks_label"),
      admin: {
        description: t("collections_commercial_quotations_remarks_description"),
        placeholder: words(t("collections_commercial_quotations_remarks_placeholder")),
      },
    },
    computed(
      {
        name: "versions",
        type: "array",
        label: t("collections_commercial_quotations_6_label"),
        admin: {
          position: "sidebar",
          description: t("collections_commercial_quotations_6_description"),
        },
        fields: [
          {
            name: "number",
            type: "text",
            label: t("collections_commercial_quotations_6_number_label"),
            admin: {
              description: t("collections_commercial_quotations_6_number_description"),
              placeholder: words(t("collections_commercial_quotations_6_number_placeholder")),
            },
            custom: { href: link.doc("quotations", "$row.id", "preview") },
          },
          {
            name: "version",
            type: "number",
            label: t("collections_commercial_quotations_6_version_label"),
            admin: {
              description: t("collections_commercial_quotations_6_version_description"),
              placeholder: words(t("collections_commercial_quotations_6_version_placeholder")),
            },
          },
          {
            name: "status",
            type: "select",
            options: QUOTE_STATUSES,
            label: t("collections_commercial_quotations_6_status_label"),
            admin: {
              description: t("collections_commercial_quotations_6_status_description"),
              placeholder: words(t("collections_commercial_quotations_6_status_placeholder")),
            },
            custom: QUOTE_TONES,
          },
          {
            name: "totalExVat",
            type: "number",
            label: t("collections_commercial_quotations_6_total_ex_vat_label"),
            admin: {
              description: t("collections_commercial_quotations_6_total_ex_vat_description"),
              placeholder: words(t("collections_commercial_quotations_6_total_ex_vat_placeholder")),
            },
            custom: formats.money("currency", { decimals: 2 }),
          },
          {
            name: "currency",
            type: "text",
            label: t("collections_commercial_quotations_6_currency_label"),
            admin: {
              description: t("collections_commercial_quotations_6_currency_description"),
              placeholder: words(t("collections_commercial_quotations_6_currency_placeholder")),
            },
          },
        ],
      },
      "#backend.collections.commercial.quotationsVersions",
    ),
    {
      name: "submission",
      type: "group",
      label: t("collections_commercial_quotations_submission_label"),
      admin: {
        description: t("collections_commercial_quotations_submission_description"),
      },
      fields: [
        {
          type: "row",
          fields: [
            {
              name: "method",
              type: "select",
              options: labelled({
                "Email from Odoo": "بريد إلكتروني من Odoo",
                "Customer procurement portal": "بوابة مشتريات العميل",
              }),
              defaultValue: "Email from Odoo",
              label: t("collections_commercial_quotations_submission_0_method_label"),
              admin: {
                description: t("collections_commercial_quotations_submission_0_method_description"),
                placeholder: words(t("collections_commercial_quotations_submission_0_method_placeholder")),
              },
            },
            {
              name: "submittedAt",
              type: "date",
              label: t("collections_commercial_quotations_submission_0_submitted_at_label"),
              admin: { description: t("collections_commercial_quotations_submission_0_submitted_at_description") },
            },
            {
              name: "followUpAt",
              type: "date",
              label: t("collections_commercial_quotations_submission_0_follow_up_at_label"),
              admin: {
                description: t("collections_commercial_quotations_submission_0_follow_up_at_description"),
              },
            },
          ],
        },
        {
          name: "portalCheck",
          type: "array",
          label: t("collections_commercial_quotations_submission_portal_check_label"),
          labels: {
            singular: t("collections_commercial_quotations_submission_portal_check_labels_singular"),
            plural: t("collections_commercial_quotations_submission_portal_check_labels_plural"),
          },
          admin: {
            description: t("collections_commercial_quotations_submission_portal_check_description"),
            condition: "#frontend.collections.commercial.quotationsSubmissionPortalCheckCondition",
          },
          fields: [
            {
              type: "row",
              fields: [
                {
                  name: "field",
                  type: "text",
                  required: true,
                  localized: true,
                  label: t("collections_commercial_quotations_submission_portal_check_field_label"),
                  admin: {
                    description: t("collections_commercial_quotations_submission_portal_check_field_description"),
                    placeholder: words(
                      t("collections_commercial_quotations_submission_portal_check_field_placeholder"),
                    ),
                  },
                },
                {
                  name: "portal",
                  type: "text",
                  label: t("collections_commercial_quotations_submission_portal_check_portal_label"),
                  admin: {
                    description: t("collections_commercial_quotations_submission_portal_check_portal_description"),
                    placeholder: words(
                      t("collections_commercial_quotations_submission_portal_check_portal_placeholder"),
                    ),
                  },
                },
                {
                  name: "quote",
                  type: "text",
                  label: t("collections_commercial_quotations_submission_portal_check_quote_label"),
                  admin: {
                    description: t("collections_commercial_quotations_submission_portal_check_quote_description"),
                    placeholder: words(
                      t("collections_commercial_quotations_submission_portal_check_quote_placeholder"),
                    ),
                  },
                },
                {
                  name: "matches",
                  type: "checkbox",
                  defaultValue: false,
                  label: t("collections_commercial_quotations_submission_portal_check_matches_label"),
                  admin: {
                    description: t("collections_commercial_quotations_submission_portal_check_matches_description"),
                  },
                },
              ],
            },
          ],
        },
        evidence("receipt", t("collections_commercial_quotations_submission_2"), {
          hint: t("collections_commercial_quotations_submission_2_hint"),
        }),
      ],
    },
    {
      name: "status",
      type: "select",
      required: true,
      defaultValue: "Draft",
      options: QUOTE_STATUSES,
      custom: QUOTE_TONES,
      label: t("collections_commercial_quotations_status_label"),
      admin: {
        position: "sidebar",
        description: t("collections_commercial_quotations_status_description"),
        placeholder: words(t("collections_commercial_quotations_status_placeholder")),
      },
    },
    {
      name: "decision",
      type: "select",
      options: QUOTE_DECISION_OPTIONS,
      label: t("collections_commercial_quotations_decision_label"),
      admin: {
        position: "sidebar",
        description: t("collections_commercial_quotations_decision_description"),
        placeholder: words(t("collections_commercial_quotations_decision_placeholder")),
      },
    },
    {
      name: "preparedBy",
      type: "relationship",
      relationTo: "users",
      label: t("collections_commercial_quotations_prepared_by_label"),
      admin: {
        position: "sidebar",
        description: t("collections_commercial_quotations_prepared_by_description"),
        placeholder: words(t("collections_commercial_quotations_prepared_by_placeholder")),
      },
    },
    {
      name: "approvedBy",
      type: "relationship",
      relationTo: "users",
      label: t("collections_commercial_quotations_approved_by_label"),
      admin: {
        position: "sidebar",
        readOnly: true,
        description: t("collections_commercial_quotations_approved_by_description"),
      },
    },
  ],
};

export const APPROVAL_TYPES_AR: Record<string, string> = {
  "Customer quotation": "عرض سعر للعميل",
  "Quotation margin exception": "استثناء هامش ربح عرض السعر",
  "Customer discount": "خصم للعميل",
  "Alternative product (internal)": "منتج بديل (داخلي)",
  "Supplier PO": "أمر شراء من مورّد",
  "Supplier deposit (payment)": "مقدّم للمورّد (دفعة)",
  "Supplier payment": "دفعة لمورّد",
  "Bank detail change": "تغيير بيانات بنكية",
  "Exchange rate": "سعر الصرف",
  "Agency pricelist": "قائمة أسعار الوكالة",
  "Approved-vendor status": "صفة المورّد المعتمد",
  "Close with exception": "إغلاق باستثناء",
};
const APPROVAL_TYPES = Object.keys(APPROVAL_TYPES_AR);

export const APPROVAL_STATUSES = ["Pending", "Approved 1 of 2", "Approved", "Rejected"];

export const PAYMENT_APPROVALS = ["Supplier deposit (payment)", "Supplier payment"];
const FINANCE_ROLES = ["management", "finance-director", "operations"];

const RECORDED = t("collections_commercial_recorded");

const PEOPLE = words(t("collections_commercial_people"));

export const Approvals: Config<CollectionConfig> = {
  slug: "approvals",
  labels: {
    singular: t("collections_commercial_approvals_labels_singular"),
    plural: t("collections_commercial_approvals_labels_plural"),
  },
  custom: {
    actions: [
      {
        label: words(t("collections_commercial_approvals_custom_actions_0_label")),
        href: link.doc("cases", "$row.case", "overview"),
        when: { case: { exists: true } },
      },
      {
        label: words(t("collections_commercial_approvals_custom_actions_1_label")),
        href: link.doc("quotations", "$row.quotation", "preview"),
        when: { quotation: { exists: true } },
      },
      {
        label: words(t("collections_commercial_approvals_custom_actions_2_label")),
        roles: COST_ROLES,
        href: link.doc("cases", "$row.case", "pricing"),
        when: { quotation: { exists: true }, case: { exists: true } },
      },
      {
        label: words(t("collections_commercial_approvals_custom_actions_3_label")),
        href: link.global("fx-rates"),
        when: { type: { equals: "Exchange rate" } },
      },
      {
        label: words(t("collections_commercial_approvals_custom_actions_4_label")),
        href: bankChangeSupplierHref(),
        when: { type: { equals: "Bank detail change" } },
      },
      {
        label: words(t("collections_commercial_approvals_custom_actions_5_label")),
        href: link.doc("purchase-orders", "$row.payment.po"),
        when: { "payment.po": { exists: true } },
      },
      {
        label: words(t("collections_commercial_approvals_custom_actions_6_label")),
        roles: FINANCE_ROLES,
        when: { status: { equals: "Approved" }, "payment.recorded": { equals: false } },
        call: { path: "/cash/record-payment", body: { approval: "$row.id" } },
        confirm: {
          heading: words(t("collections_commercial_approvals_custom_actions_6_confirm_heading")),
          text: words(t("collections_commercial_approvals_custom_actions_6_confirm_text")),
          label: words(t("collections_commercial_approvals_custom_actions_6_confirm_label")),
        },
        fields: [
          {
            type: "text",
            name: "reference",
            label: words(t("collections_commercial_approvals_custom_actions_6_reference_label")),
            required: true,
            defaultValue: "$row.payment.reference",
          },
        ],
        done: words(t("collections_commercial_approvals_custom_actions_6_done")),
      },
      {
        label: words(t("collections_commercial_approvals_custom_actions_7_label")),
        tone: "error",
        when: { canDecide: { equals: true } },
        call: decide("Reject"),
        confirm: {
          heading: words(t("collections_commercial_approvals_custom_actions_7_confirm_heading")),
          text: words({ en: `$row.title\n${RECORDED.en}`, ar: `$row.title\n${RECORDED.ar}` }),
          label: words(t("collections_commercial_approvals_custom_actions_7_confirm_label")),
          tone: "error",
        },
        fields: [
          {
            type: "textarea",
            name: "reason",
            label: words(t("collections_commercial_approvals_custom_actions_7_reason_label")),
            required: true,
            admin: {
              placeholder: words(t("collections_commercial_approvals_custom_actions_7_reason_placeholder")),
            },
          },
        ],
        reply: true,
      },
      {
        label: words(t("collections_commercial_approvals_custom_actions_8_label")),
        main: true,
        when: { canDecide: { equals: true }, twoPerson: { not_equals: true } },
        call: decide("Approve"),
        reply: true,
      },
      {
        label: words(t("collections_commercial_approvals_custom_actions_9_label")),
        main: true,
        when: { canDecide: { equals: true }, twoPerson: { equals: true } },
        call: decide("Approve"),
        confirm: {
          heading: words(t("collections_commercial_approvals_custom_actions_9_confirm_heading")),
          text: words({ en: `$row.title$row.afterYou\n${RECORDED.en}`, ar: `$row.title$row.afterYou\n${RECORDED.ar}` }),
          label: words(t("collections_commercial_approvals_custom_actions_9_confirm_label")),
        },
        fields: [
          {
            type: "textarea",
            name: "reason",
            label: words(t("collections_commercial_approvals_custom_actions_9_reason_label")),
            admin: {
              placeholder: words(t("collections_commercial_approvals_custom_actions_9_reason_placeholder")),
            },
          },
        ],
        reply: true,
      },
    ],
  } satisfies CollectionSettings,
  admin: {
    useAsTitle: "title",
    defaultColumns: ["title", "type", "status", "requestedBy", "createdAt"],
    group: t("collections_commercial_approvals_group"),
  },
  defaultSort: "-createdAt",
  access: {
    read: "#backend.collections.commercial.approvalsAccessRead",
    create: "#backend.collections.commercial.approvalsAccessCreate",
    update: "#backend.collections.commercial.approvalsAccessUpdate",
    delete: "#backend.collections.commercial.approvalsAccessDelete",
  },
  hooks: {
    beforeChange: ["#backend.collections.commercial.approvalsBeforeChange", "#backend.machines.approvalStatusMove"],
    afterChange: ["#backend.collections.commercial.approvalsAfterChange"],
  },
  fields: [
    {
      name: "title",
      type: "text",
      required: true,
      localized: true,
      label: t("collections_commercial_approvals_title_label"),
      admin: {
        description: t("collections_commercial_approvals_title_description"),
        placeholder: words(t("collections_commercial_approvals_title_placeholder")),
      },
    },
    {
      type: "row",
      fields: [
        {
          name: "type",
          type: "select",
          required: true,
          access: { read: "#backend.collections.commercial.hiddenFromSales" },
          label: t("collections_commercial_approvals_1_type_label"),
          admin: {
            description: t("collections_commercial_approvals_1_type_description"),
            placeholder: words(t("collections_commercial_approvals_1_type_placeholder")),
          },
          custom: tones(Object.fromEntries(APPROVAL_TYPES.map((t) => [t, "primary" as const]))),
          options: labelled(APPROVAL_TYPES_AR),
        },
        caseRef(false, {
          hint: t("collections_commercial_approvals_1_1_hint"),
          placeholder: CASE_PLACEHOLDER,
        }),
      ],
    },
    {
      name: "detail",
      type: "textarea",
      localized: true,
      access: { read: "#backend.collections.commercial.hiddenFromSales" },
      label: t("collections_commercial_approvals_detail_label"),
      admin: {
        description: t("collections_commercial_approvals_detail_description"),
        placeholder: words(t("collections_commercial_approvals_detail_placeholder")),
      },
    },
    {
      name: "subject",
      type: "relationship",
      relationTo: ["quotations", "purchase-orders", "payments", "suppliers", "pricelists"],
      label: t("collections_commercial_approvals_subject_label"),
      admin: {
        description: t("collections_commercial_approvals_subject_description"),
        placeholder: words(t("collections_commercial_approvals_subject_placeholder")),
      },
    },
    {
      type: "row",
      fields: [
        {
          name: "requestedBy",
          type: "relationship",
          relationTo: "users",
          defaultValue: "#backend.collections.commercial.approvalsRequestedByDefaultValue",
          label: t("collections_commercial_approvals_4_requested_by_label"),
          admin: {
            description: t("collections_commercial_approvals_4_requested_by_description"),
            placeholder: PEOPLE,
          },
        },
        {
          name: "approvers",
          type: "relationship",
          relationTo: "users",
          hasMany: true,
          label: t("collections_commercial_approvals_4_approvers_label"),
          admin: {
            description: t("collections_commercial_approvals_4_approvers_description"),
            placeholder: PEOPLE,
          },
        },
        {
          name: "twoPerson",
          type: "checkbox",
          label: t("collections_commercial_approvals_4_two_person_label"),
          defaultValue: false,
          admin: {
            description: t("collections_commercial_approvals_4_two_person_description"),
          },
        },
      ],
    },
    {
      name: "decisions",
      type: "array",
      label: t("collections_commercial_approvals_decisions_label"),
      labels: {
        singular: t("collections_commercial_approvals_decisions_labels_singular"),
        plural: t("collections_commercial_approvals_decisions_labels_plural"),
      },
      admin: {
        description: t("collections_commercial_approvals_decisions_description"),
      },
      fields: [
        {
          type: "row",
          fields: [
            {
              name: "user",
              type: "relationship",
              relationTo: "users",
              label: t("collections_commercial_approvals_decisions_0_user_label"),
              admin: {
                description: t("collections_commercial_approvals_decisions_0_user_description"),
                placeholder: PEOPLE,
              },
            },
            {
              name: "decision",
              type: "select",
              options: labelled({ Approve: "اعتماد", Reject: "إعادة" }),
              required: true,
              label: t("collections_commercial_approvals_decisions_0_decision_label"),
              admin: {
                description: t("collections_commercial_approvals_decisions_0_decision_description"),
                placeholder: words(t("collections_commercial_approvals_decisions_0_decision_placeholder")),
              },
            },
            {
              name: "at",
              type: "date",
              label: t("collections_commercial_approvals_decisions_0_at_label"),
              admin: { description: t("collections_commercial_approvals_decisions_0_at_description") },
            },
          ],
        },
        {
          name: "reason",
          type: "textarea",
          localized: true,
          label: t("collections_commercial_approvals_decisions_reason_label"),
          admin: {
            description: t("collections_commercial_approvals_decisions_reason_description"),
            placeholder: words(t("collections_commercial_approvals_decisions_reason_placeholder")),
          },
        },
      ],
    },
    {
      name: "status",
      type: "select",
      options: labelled(APPROVAL_STATUS_AR),
      defaultValue: "Pending",
      label: t("collections_commercial_approvals_status_label"),
      custom: tones({ Pending: "warning", "Approved 1 of 2": "info", Approved: "success", Rejected: "error" }),
      admin: {
        position: "sidebar",
        readOnly: true,
        description: t("collections_commercial_approvals_status_description"),
      },
    },
    computed(
      {
        name: "canDecide",
        type: "checkbox",
        label: t("collections_commercial_approvals_7_label"),
        admin: {
          position: "sidebar",
          description: t("collections_commercial_approvals_7_description"),
        },
      },
      "#backend.collections.commercial.approvalsCanDecide",
    ),
    computed(
      {
        name: "progress",
        type: "text",
        label: t("collections_commercial_approvals_8_label"),
        admin: {
          position: "sidebar",
          description: t("collections_commercial_approvals_8_description"),
        },
      },
      "#backend.collections.commercial.approvalsProgress",
    ),
    computed(
      {
        name: "whoDecides",
        type: "text",
        label: t("collections_commercial_approvals_9_label"),
        admin: {
          position: "sidebar",
          description: t("collections_commercial_approvals_9_description"),
        },
      },
      "#backend.collections.commercial.approvalsWhoDecides",
    ),
    computed(
      {
        name: "why",
        type: "text",
        label: t("collections_commercial_approvals_10_label"),
        admin: {
          position: "sidebar",
          description: t("collections_commercial_approvals_10_description"),
        },
      },
      "#backend.collections.commercial.approvalsWhy",
    ),
    computed(
      { name: "afterYou", type: "text", admin: { hidden: true } },
      "#backend.collections.commercial.approvalsAfterYou",
    ),
    computed(
      {
        name: "rule",
        type: "text",
        label: t("collections_commercial_approvals_12_label"),
        admin: { hidden: true },
        custom: { toneWhen: [{ when: { twoPerson: { equals: true } }, tone: "warning" }] },
      },
      "#backend.collections.commercial.approvalsRule",
    ),
    computed(
      {
        name: "evidence",
        type: "textarea",
        label: t("collections_commercial_approvals_13_label"),
        admin: {
          description: t("collections_commercial_approvals_13_description"),
        },
      },
      "#backend.collections.commercial.approvalsEvidence",
    ),
    computed(
      {
        name: "quotation",
        type: "relationship",
        relationTo: "quotations",
        label: t("collections_commercial_approvals_14_label"),
        admin: {
          position: "sidebar",
          description: t("collections_commercial_approvals_14_description"),
        },
      },
      "#backend.collections.commercial.approvalsQuotation",
    ),
    computed(
      {
        name: "payment",
        type: "group",
        label: t("collections_commercial_approvals_15_label"),
        admin: {
          description: t("collections_commercial_approvals_15_description"),
          condition: "#frontend.collections.commercial.approvalsCondition",
        },
        fields: [
          {
            type: "row",
            fields: [
              {
                name: "purchaseOrder",
                type: "text",
                label: t("collections_commercial_approvals_15_0_purchase_order_label"),
                admin: {
                  description: t("collections_commercial_approvals_15_0_purchase_order_description"),
                  placeholder: words(t("collections_commercial_approvals_15_0_purchase_order_placeholder")),
                },
              },
              {
                name: "supplier",
                type: "text",
                label: t("collections_commercial_approvals_15_0_supplier_label"),
                admin: {
                  description: t("collections_commercial_approvals_15_0_supplier_description"),
                  placeholder: words(t("collections_commercial_approvals_15_0_supplier_placeholder")),
                },
              },
              {
                name: "currency",
                type: "text",
                label: t("collections_commercial_approvals_15_0_currency_label"),
                admin: {
                  description: t("collections_commercial_approvals_15_0_currency_description"),
                  placeholder: words(t("collections_commercial_approvals_15_0_currency_placeholder")),
                },
              },
              {
                name: "amount",
                type: "number",
                label: t("collections_commercial_approvals_15_0_amount_label"),
                admin: {
                  description: t("collections_commercial_approvals_15_0_amount_description"),
                  placeholder: words(t("collections_commercial_approvals_15_0_amount_placeholder")),
                },
                custom: formats.money("currency"),
              },
            ],
          },
          {
            type: "row",
            fields: [
              {
                name: "kind",
                type: "text",
                label: t("collections_commercial_approvals_15_1_kind_label"),
                admin: {
                  description: t("collections_commercial_approvals_15_1_kind_description"),
                  placeholder: words(t("collections_commercial_approvals_15_1_kind_placeholder")),
                },
              },
              {
                name: "recorded",
                type: "checkbox",
                label: t("collections_commercial_approvals_15_1_recorded_label"),
                admin: {
                  description: t("collections_commercial_approvals_15_1_recorded_description"),
                },
              },
              {
                name: "open",
                type: "checkbox",
                label: t("collections_commercial_approvals_15_1_open_label"),
                admin: {
                  description: t("collections_commercial_approvals_15_1_open_description"),
                },
              },
            ],
          },
          { name: "po", type: "text", admin: { hidden: true } },
          { name: "amountText", type: "text", admin: { hidden: true } },
          {
            name: "reference",
            type: "text",
            label: t("collections_commercial_approvals_15_reference_label"),
            admin: { hidden: true },
          },
        ],
      },
      "#backend.collections.commercial.approvalsPayment",
    ),
  ],
};

export const CustomerPOs: Config<CollectionConfig> = {
  slug: "customer-pos",
  labels: {
    singular: t("collections_commercial_customer_pos_labels_singular"),
    plural: t("collections_commercial_customer_pos_labels_plural"),
  },
  admin: {
    useAsTitle: "number",
    defaultColumns: ["number", "case", "quotation", "status", "receivedAt"],
    group: t("collections_commercial_customer_pos_group"),
  },
  access: deskAccess,
  hooks: {
    beforeChange: ["#backend.collections.commercial.customerPOsBeforeChange"],
  },
  fields: [
    {
      type: "row",
      fields: [
        {
          name: "number",
          type: "text",
          required: true,
          unique: true,
          label: t("collections_commercial_customer_pos_0_number_label"),
          admin: {
            description: t("collections_commercial_customer_pos_0_number_description"),
            placeholder: words(t("collections_commercial_customer_pos_0_number_placeholder")),
          },
        },
        caseRef(true, {
          hint: t("collections_commercial_customer_pos_0_1_hint"),
          placeholder: CASE_PLACEHOLDER,
        }),
        {
          name: "quotation",
          type: "relationship",
          relationTo: "quotations",
          required: true,
          label: t("collections_commercial_customer_pos_0_quotation_label"),
          admin: {
            description: t("collections_commercial_customer_pos_0_quotation_description"),
            placeholder: words(t("collections_commercial_customer_pos_0_quotation_placeholder")),
          },
        },
      ],
    },
    {
      type: "row",
      fields: [
        {
          name: "receivedAt",
          type: "date",
          label: t("collections_commercial_customer_pos_1_received_at_label"),
          admin: { description: t("collections_commercial_customer_pos_1_received_at_description") },
        },
        {
          name: "billingEntity",
          type: "text",
          label: t("collections_commercial_customer_pos_1_billing_entity_label"),
          admin: {
            description: t("collections_commercial_customer_pos_1_billing_entity_description"),
            placeholder: words(t("collections_commercial_customer_pos_1_billing_entity_placeholder")),
          },
        },
        {
          name: "file",
          type: "upload",
          relationTo: "media",
          label: t("collections_commercial_customer_pos_1_file_label"),
          admin: {
            description: t("collections_commercial_customer_pos_1_file_description"),
          },
        },
      ],
    },
    {
      name: "checks",
      type: "array",
      label: t("collections_commercial_customer_pos_checks_label"),
      labels: {
        singular: t("collections_commercial_customer_pos_checks_labels_singular"),
        plural: t("collections_commercial_customer_pos_checks_labels_plural"),
      },
      admin: {
        description: t("collections_commercial_customer_pos_checks_description"),
      },
      fields: [
        {
          type: "row",
          fields: [
            {
              name: "lineNo",
              type: "number",
              min: 0,
              label: t("collections_commercial_customer_pos_checks_0_line_no_label"),
              admin: {
                description: t("collections_commercial_customer_pos_checks_0_line_no_description"),
                placeholder: words(t("collections_commercial_customer_pos_checks_0_line_no_placeholder")),
              },
            },
            {
              name: "field",
              type: "select",
              required: true,
              label: t("collections_commercial_customer_pos_checks_0_field_label"),
              admin: {
                description: t("collections_commercial_customer_pos_checks_0_field_description"),
                placeholder: words(t("collections_commercial_customer_pos_checks_0_field_placeholder")),
              },
              options: labelled({
                Price: "السعر",
                Quantity: "الكمية",
                "Pack size": "حجم العبوة",
                Specification: "المواصفات",
                Currency: "العملة",
                Taxes: "الضرائب",
                "Delivery terms": "شروط التسليم",
                "Billing entity": "جهة الفوترة",
                "Payment terms": "شروط الدفع",
                "Quote validity": "صلاحية العرض",
              }),
            },
            {
              name: "matches",
              type: "checkbox",
              defaultValue: false,
              label: t("collections_commercial_customer_pos_checks_0_matches_label"),
              admin: {
                description: t("collections_commercial_customer_pos_checks_0_matches_description"),
              },
            },
          ],
        },
        {
          type: "row",
          fields: [
            {
              name: "po",
              type: "text",
              label: t("collections_commercial_customer_pos_checks_1_po_label"),
              admin: {
                description: t("collections_commercial_customer_pos_checks_1_po_description"),
                placeholder: words(t("collections_commercial_customer_pos_checks_1_po_placeholder")),
              },
            },
            {
              name: "quote",
              type: "text",
              label: t("collections_commercial_customer_pos_checks_1_quote_label"),
              admin: {
                description: t("collections_commercial_customer_pos_checks_1_quote_description"),
                placeholder: words(t("collections_commercial_customer_pos_checks_1_quote_placeholder")),
              },
            },
          ],
        },
        {
          name: "resolution",
          type: "text",
          localized: true,
          label: t("collections_commercial_customer_pos_checks_resolution_label"),
          admin: {
            description: t("collections_commercial_customer_pos_checks_resolution_description"),
            placeholder: words(t("collections_commercial_customer_pos_checks_resolution_placeholder")),
          },
          custom: {
            about: t("collections_commercial_customer_pos_checks_resolution_custom_about"),
          },
        },
        evidence("evidence", t("collections_commercial_customer_pos_checks_3"), {
          hint: t("collections_commercial_customer_pos_checks_3_hint"),
        }),
      ],
    },
    {
      name: "unawarded",
      type: "array",
      label: t("collections_commercial_customer_pos_unawarded_label"),
      labels: {
        singular: t("collections_commercial_customer_pos_unawarded_labels_singular"),
        plural: t("collections_commercial_customer_pos_unawarded_labels_plural"),
      },
      admin: {
        description: t("collections_commercial_customer_pos_unawarded_description"),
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
              label: t("collections_commercial_customer_pos_unawarded_line_no_label"),
              admin: {
                description: t("collections_commercial_customer_pos_unawarded_line_no_description"),
                placeholder: words(t("collections_commercial_customer_pos_unawarded_line_no_placeholder")),
              },
            },
            {
              name: "outcome",
              type: "select",
              options: labelled({ "Open — revision to follow": "مفتوح — يتبعه عرض معدَّل", Closed: "مغلق" }),
              required: true,
              label: t("collections_commercial_customer_pos_unawarded_outcome_label"),
              admin: {
                description: t("collections_commercial_customer_pos_unawarded_outcome_description"),
                placeholder: words(t("collections_commercial_customer_pos_unawarded_outcome_placeholder")),
              },
            },
            {
              name: "reason",
              type: "text",
              localized: true,
              label: t("collections_commercial_customer_pos_unawarded_reason_label"),
              admin: {
                description: t("collections_commercial_customer_pos_unawarded_reason_description"),
                placeholder: words(t("collections_commercial_customer_pos_unawarded_reason_placeholder")),
              },
            },
          ],
        },
      ],
    },
    {
      name: "status",
      type: "text",
      label: t("collections_commercial_customer_pos_status_label"),
      admin: {
        position: "sidebar",
        readOnly: true,
        description: t("collections_commercial_customer_pos_status_description"),
      },
    },
    {
      name: "openMismatches",
      type: "number",
      label: t("collections_commercial_customer_pos_open_mismatches_label"),
      admin: {
        position: "sidebar",
        readOnly: true,
        description: t("collections_commercial_customer_pos_open_mismatches_description"),
      },
    },
  ],
};
