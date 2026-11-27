import { t } from "../i18n/index.ts";
import type { Field, GlobalConfig, PayloadRequest } from "payload";
import {
  CURRENCIES,
  DAY,
  ROLE_OPTIONS,
  STORE_OPTIONS,
  TODAY,
  anyone,
  choices,
  inLanguage,
  loggedIn,
  management,
  type Words,
  asText,
  words,
} from "../collections/shared.ts";
import { formats, tones, type CollectionAction, type CollectionSettings } from "saastemlycrm-design-system/contracts";
import { approvalRulesBefore } from "../pages/approval-rules.ts";
import { Assistant } from "./dashboard.ts";
import { shellGlobals } from "../shell.ts";

const managementOnly: GlobalConfig["access"] = { read: anyone, update: management };
const staffRead: GlobalConfig["access"] = { read: loggedIn, update: management };

export const LANGUAGES = [
  { label: t("globals_index_languages_en_label"), value: "en" },
  { label: t("globals_index_languages_ar_label"), value: "ar" },
];

export const PERMISSIONS = [
  {
    key: "clientInfo",
    label: "Client info",
    hint: "Lets the role open customers, vessels and cases.",
    enforced: "Read access on customers, vessels and cases",
    ar: { label: "بيانات العملاء", hint: "يتيح للدور فتح العملاء والسفن والملفات." },
  },
  {
    key: "supplierCosts",
    label: "Supplier costs",
    hint: "Lets the role see what suppliers charge. Hidden from Sales.",
    enforced: "Field access on offers, supplier prices and case pricing (hidden from Sales)",
    ar: { label: "تكاليف الموردين", hint: "يتيح للدور رؤية أسعار الموردين. مخفي عن المبيعات." },
  },
  {
    key: "margins",
    label: "Margins",
    hint: "Lets the role see line margins and profit. Hidden from Sales.",
    enforced: "Field access on line margins and profit (hidden from Sales)",
    ar: { label: "الهوامش", hint: "يتيح للدور رؤية هوامش البنود والربح. مخفي عن المبيعات." },
  },
  {
    key: "approveQuotes",
    label: "Approve quotes & discounts",
    hint: "Lets the role approve customer quotations and discounts.",
    enforced: "Approval rules: customer quotation, discount",
    ar: { label: "اعتماد العروض والخصومات", hint: "يتيح للدور اعتماد عروض أسعار العملاء والخصومات." },
  },
  {
    key: "approvePOs",
    label: "Approve supplier POs",
    hint: "Lets the role approve purchase orders to suppliers.",
    enforced: "Approval rules: supplier PO",
    ar: { label: "اعتماد أوامر شراء الموردين", hint: "يتيح للدور اعتماد أوامر الشراء للموردين." },
  },
  {
    key: "approvePayments",
    label: "Approve payments & bank changes",
    hint: "Lets the role approve deposits, payments and bank detail changes.",
    enforced: "Approval rules: deposits and payments; bank changes need two people",
    ar: {
      label: "اعتماد المدفوعات وتغييرات البنك",
      hint: "يتيح للدور اعتماد الدفعات المقدمة والمدفوعات وتغيير البيانات البنكية.",
    },
  },
  {
    key: "sendExternal",
    label: "Send external messages",
    hint: "Lets the role email or message customers and suppliers.",
    enforced: "Only approved templates send automatically; anything else is sent by a person",
    ar: { label: "إرسال رسائل خارجية", hint: "يتيح للدور مراسلة العملاء والموردين بالبريد أو الرسائل." },
  },
  {
    key: "accounting",
    label: "Accounting postings",
    hint: "Lets the role post invoices, bills and payments.",
    enforced: "Create / update on invoices, bills and payments",
    ar: { label: "القيود المحاسبية", hint: "يتيح للدور ترحيل الفواتير وفواتير الموردين والمدفوعات." },
  },
] as const;

async function namesByRole(req: PayloadRequest): Promise<Map<string, string[]>> {
  const ctx = (req.context ??= {}) as { namesByRole?: Promise<Map<string, string[]>> };
  ctx.namesByRole ??= req.payload
    .find({ collection: "users" as never, depth: 0, pagination: false, sort: "name" } as never)
    .then(({ docs }) => {
      const by = new Map<string, string[]>();
      for (const u of docs as unknown as { role?: string; name?: string }[])
        if (u.role) by.set(u.role, [...(by.get(u.role) ?? []), String(u.name ?? "")]);
      return by;
    });
  return ctx.namesByRole;
}

const permissionsMatrix = {
  name: "permissions",
  type: "array",
  label: t("globals_index_permissions_matrix_label"),
  labels: {
    singular: t("globals_index_permissions_matrix_labels_singular"),
    plural: t("globals_index_permissions_matrix_labels_plural"),
  },
  admin: {
    description: t("globals_index_permissions_matrix_description"),
  },
  custom: {
    actions: [
      {
        label: words(t("globals_index_permissions_matrix_custom_actions_label")),
        roles: ["management"],
        call: { path: "/roles/permission", body: { role: "$row.role" } },
        fields: PERMISSIONS.map((p) => ({
          type: "checkbox",
          name: p.key,
          label: words({ en: p.label, ar: p.ar.label }),
          admin: { description: words({ en: p.hint, ar: p.ar.hint }) },
          defaultValue: `$row.${p.key}`,
        })),
        done: words(t("globals_index_permissions_matrix_custom_actions_done")),
      },
    ] satisfies CollectionAction[],
  },
  fields: [
    {
      type: "row",
      fields: [
        {
          name: "role",
          type: "select",
          label: t("globals_index_permissions_matrix_0_role_label"),
          required: true,
          options: [
            ...ROLE_OPTIONS,
            { label: t("globals_index_permissions_matrix_0_role_options_system_label"), value: "system" },
          ],
          admin: {
            description: t("globals_index_permissions_matrix_0_role_description"),
            placeholder: t("globals_index_permissions_matrix_0_role_placeholder"),
          },
        },
        {
          name: "note",
          type: "text",
          label: t("globals_index_permissions_matrix_0_note_label"),
          localized: true,
          admin: {
            description: t("globals_index_permissions_matrix_0_note_description"),
            placeholder: t("globals_index_permissions_matrix_0_note_placeholder"),
          },
        },
      ],
    },
    {
      name: "people",
      type: "text",
      label: t("globals_index_permissions_matrix_people_label"),
      virtual: true,
      admin: {
        readOnly: true,
        description: t("globals_index_permissions_matrix_people_description"),
      },
      hooks: {
        afterRead: [
          async ({ siblingData, req }: { siblingData?: { role?: string }; req: PayloadRequest }) => {
            if (!req.user) return undefined;
            const role = String(siblingData?.role ?? "");
            const names = (await namesByRole(req)).get(role) ?? [];
            if (names.length) return names.join(", ");
            return role === "system"
              ? inLanguage(req, t("globals_index_permissions_matrix_people_after_read"))
              : undefined;
          },
        ],
      },
    },
    {
      type: "row",
      fields: PERMISSIONS.map((p) => ({
        name: p.key,
        type: "checkbox" as const,
        label: { en: p.label, ar: p.ar.label },
        admin: { description: { en: p.hint, ar: p.ar.hint } },
        defaultValue: false,
        custom: { toneWhen: [{ when: { [p.key]: { equals: true } }, tone: "success" as const }] },
      })),
    },
  ],
} as Field;

export const Settings: GlobalConfig = {
  slug: "settings",
  label: t("globals_index_settings_label"),
  admin: { group: t("globals_index_settings_group") },
  access: managementOnly,
  fields: [
    {
      type: "tabs",
      tabs: [
        {
          label: t("globals_index_settings_0_label"),
          fields: [
            {
              name: "companyName",
              type: "text",
              label: t("globals_index_settings_0_company_name_label"),
              defaultValue: "Golden Sea",
              admin: {
                description: t("globals_index_settings_0_company_name_description"),
                placeholder: t("globals_index_settings_0_company_name_placeholder"),
              },
            },
            {
              name: "workingHours",
              type: "text",
              label: t("globals_index_settings_0_working_hours_label"),
              defaultValue: "Sun–Thu 08:00–17:00",
              admin: {
                description: t("globals_index_settings_0_working_hours_description"),
                placeholder: t("globals_index_settings_0_working_hours_placeholder"),
              },
            },
            {
              type: "row",
              fields: [
                {
                  name: "timezone",
                  type: "text",
                  label: t("globals_index_settings_0_2_timezone_label"),
                  defaultValue: "Africa/Cairo",
                  admin: {
                    description: t("globals_index_settings_0_2_timezone_description"),
                    placeholder: t("globals_index_settings_0_2_timezone_placeholder"),
                  },
                },
                {
                  name: "baseCurrency",
                  type: "select",
                  label: t("globals_index_settings_0_2_base_currency_label"),
                  options: CURRENCIES,
                  defaultValue: "EGP",
                  admin: {
                    description: t("globals_index_settings_0_2_base_currency_description"),
                    placeholder: words(t("globals_index_settings_0_2_base_currency_placeholder")),
                  },
                },
                {
                  name: "defaultQuoteCurrency",
                  type: "select",
                  label: t("globals_index_settings_0_2_default_quote_currency_label"),
                  options: CURRENCIES,
                  defaultValue: "USD",
                  admin: {
                    description: t("globals_index_settings_0_2_default_quote_currency_description"),
                    placeholder: words(t("globals_index_settings_0_2_default_quote_currency_placeholder")),
                  },
                },
              ],
            },
            {
              name: "service24x7",
              type: "checkbox",
              label: t("globals_index_settings_0_service24x7_label"),
              defaultValue: true,
              admin: {
                description: t("globals_index_settings_0_service24x7_description"),
              },
            },
            {
              type: "row",
              fields: [
                {
                  name: "defaultLanguage",
                  type: "select",
                  label: t("globals_index_settings_0_4_default_language_label"),
                  options: LANGUAGES,
                  defaultValue: "en",
                  admin: {
                    description: t("globals_index_settings_0_4_default_language_description"),
                    placeholder: words(t("globals_index_settings_0_4_default_language_placeholder")),
                  },
                },
                {
                  name: "documentLanguages",
                  type: "select",
                  hasMany: true,
                  label: t("globals_index_settings_0_4_document_languages_label"),
                  options: LANGUAGES,
                  defaultValue: ["en", "ar"],
                  admin: {
                    description: t("globals_index_settings_0_4_document_languages_description"),
                    placeholder: words(t("globals_index_settings_0_4_document_languages_placeholder")),
                  },
                },
              ],
            },
          ],
        },
        {
          label: t("globals_index_settings_1_label"),
          fields: [
            {
              type: "row",
              fields: [
                {
                  name: "marginFloor",
                  type: "number",
                  label: t("globals_index_settings_1_0_margin_floor_label"),
                  defaultValue: 15,
                  min: 0,
                  max: 100,
                  admin: {
                    description: t("globals_index_settings_1_0_margin_floor_description"),
                    placeholder: t("globals_index_settings_1_0_margin_floor_placeholder"),
                  },
                },
                {
                  name: "vatRatePct",
                  type: "number",
                  label: t("globals_index_settings_1_0_vat_rate_pct_label"),
                  defaultValue: 14,
                  min: 0,
                  max: 100,
                  admin: {
                    description: t("globals_index_settings_1_0_vat_rate_pct_description"),
                    placeholder: t("globals_index_settings_1_0_vat_rate_pct_placeholder"),
                  },
                },
                {
                  name: "quoteValidityDays",
                  type: "number",
                  label: t("globals_index_settings_1_0_quote_validity_days_label"),
                  defaultValue: 7,
                  min: 1,
                  admin: {
                    description: t("globals_index_settings_1_0_quote_validity_days_description"),
                    placeholder: t("globals_index_settings_1_0_quote_validity_days_placeholder"),
                  },
                },
              ],
            },
            {
              name: "defaultPaymentTerms",
              type: "text",
              label: t("globals_index_settings_1_default_payment_terms_label"),
              localized: true,
              defaultValue: "90 days from invoice date",
              admin: {
                description: t("globals_index_settings_1_default_payment_terms_description"),
                placeholder: t("globals_index_settings_1_default_payment_terms_placeholder"),
              },
            },
            {
              name: "quoteRemarks",
              type: "textarea",
              localized: true,
              label: t("globals_index_settings_1_quote_remarks_label"),
              admin: {
                description: t("globals_index_settings_1_quote_remarks_description"),
                placeholder: t("globals_index_settings_1_quote_remarks_placeholder"),
              },
            },
            {
              name: "quoteFooter",
              type: "text",
              label: t("globals_index_settings_1_quote_footer_label"),
              localized: true,
              admin: {
                description: t("globals_index_settings_1_quote_footer_description"),
                placeholder: t("globals_index_settings_1_quote_footer_placeholder"),
              },
            },
          ],
        },
        { label: t("globals_index_settings_2_label"), fields: [permissionsMatrix] },
        {
          label: t("globals_index_settings_3_label"),
          fields: [
            {
              type: "row",
              fields: [
                {
                  name: "rfqPrefix",
                  type: "text",
                  label: t("globals_index_settings_3_rfq_prefix_label"),
                  defaultValue: "GS-RFQ-",
                  admin: {
                    description: t("globals_index_settings_3_rfq_prefix_description"),
                    placeholder: t("globals_index_settings_3_rfq_prefix_placeholder"),
                  },
                },
                {
                  name: "servicePrefix",
                  type: "text",
                  label: t("globals_index_settings_3_service_prefix_label"),
                  defaultValue: "GS-SVC-",
                  admin: {
                    description: t("globals_index_settings_3_service_prefix_description"),
                    placeholder: t("globals_index_settings_3_service_prefix_placeholder"),
                  },
                },
                {
                  name: "quotePrefix",
                  type: "text",
                  label: t("globals_index_settings_3_quote_prefix_label"),
                  defaultValue: "GS-Q-",
                  admin: {
                    description: t("globals_index_settings_3_quote_prefix_description"),
                    placeholder: t("globals_index_settings_3_quote_prefix_placeholder"),
                  },
                },
                {
                  name: "supplierRfqPrefix",
                  type: "text",
                  label: t("globals_index_settings_3_supplier_rfq_prefix_label"),
                  defaultValue: "GS-SRFQ-",
                  admin: {
                    description: t("globals_index_settings_3_supplier_rfq_prefix_description"),
                    placeholder: t("globals_index_settings_3_supplier_rfq_prefix_placeholder"),
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  ],
};

export const FxRates: GlobalConfig = {
  slug: "fx-rates",
  label: t("globals_index_fx_rates_label"),
  admin: { group: t("globals_index_fx_rates_group") },
  access: staffRead,
  hooks: {
    beforeChange: [
      ({ data }) => {
        const rates = (data.rates as { currency?: string; status?: string; date?: string }[] | undefined) ?? [];
        for (const cur of CURRENCIES) {
          const approved = rates.filter(
            (r) => r.currency === cur && (r.status === "Active" || r.status === "Superseded"),
          );
          approved.sort((a, b) => String(b.date).localeCompare(String(a.date)));
          approved.forEach((r, i) => (r.status = i === 0 ? "Active" : "Superseded"));
        }
        return data;
      },
    ],
  },
  fields: [
    {
      name: "rates",
      type: "array",
      label: t("globals_index_fx_rates_rates_label"),
      labels: {
        singular: t("globals_index_fx_rates_rates_labels_singular"),
        plural: t("globals_index_fx_rates_rates_labels_plural"),
      },
      admin: { description: t("globals_index_fx_rates_rates_description") },
      custom: {
        about: t("globals_index_fx_rates_rates_custom_about"),
      },
      fields: [
        {
          type: "row",
          fields: [
            {
              name: "currency",
              type: "select",
              label: t("globals_index_fx_rates_rates_0_currency_label"),
              options: CURRENCIES.filter((c) => c !== "EGP"),
              required: true,
              admin: {
                description: t("globals_index_fx_rates_rates_0_currency_description"),
                placeholder: words(t("globals_index_fx_rates_rates_0_currency_placeholder")),
              },
            },
            {
              name: "egpPerUnit",
              type: "number",
              min: 0,
              required: true,
              label: t("globals_index_fx_rates_rates_0_egp_per_unit_label"),
              admin: {
                description: t("globals_index_fx_rates_rates_0_egp_per_unit_description"),
                placeholder: t("globals_index_fx_rates_rates_0_egp_per_unit_placeholder"),
              },
            },
            {
              name: "date",
              type: "date",
              label: t("globals_index_fx_rates_rates_0_date_label"),
              required: true,
              admin: { description: t("globals_index_fx_rates_rates_0_date_description") },
            },
          ],
        },
        {
          type: "row",
          fields: [
            {
              name: "source",
              type: "text",
              label: t("globals_index_fx_rates_rates_1_source_label"),
              defaultValue: "CBE mid-rate + 0.5% buffer",
              admin: {
                description: t("globals_index_fx_rates_rates_1_source_description"),
                placeholder: t("globals_index_fx_rates_rates_1_source_placeholder"),
              },
            },
            {
              name: "proposedBy",
              type: "relationship",
              label: t("globals_index_fx_rates_rates_1_proposed_by_label"),
              relationTo: "users",
              admin: {
                description: t("globals_index_fx_rates_rates_1_proposed_by_description"),
                placeholder: words(t("globals_index_fx_rates_rates_1_proposed_by_placeholder")),
              },
            },
            {
              name: "approvedBy",
              type: "relationship",
              label: t("globals_index_fx_rates_rates_1_approved_by_label"),
              relationTo: "users",
              admin: {
                description: t("globals_index_fx_rates_rates_1_approved_by_description"),
                placeholder: words(t("globals_index_fx_rates_rates_1_approved_by_placeholder")),
              },
            },
            {
              name: "status",
              type: "select",
              label: t("globals_index_fx_rates_rates_1_status_label"),
              options: [
                {
                  value: "Awaiting approval",
                  label: t("globals_index_fx_rates_rates_1_status_options_awaiting_approval_label"),
                },
                { value: "Active", label: t("globals_index_fx_rates_rates_1_status_options_active_label") },
                { value: "Superseded", label: t("globals_index_fx_rates_rates_1_status_options_superseded_label") },
                { value: "Rejected", label: t("globals_index_fx_rates_rates_1_status_options_rejected_label") },
              ],
              defaultValue: "Awaiting approval",
              admin: {
                description: t("globals_index_fx_rates_rates_1_status_description"),
                placeholder: words(t("globals_index_fx_rates_rates_1_status_placeholder")),
              },
            },
          ],
        },
      ],
    },
    {
      name: "recheckOpenQuotes",
      type: "checkbox",
      label: t("globals_index_fx_rates_recheck_open_quotes_label"),
      defaultValue: true,
      admin: {
        description: t("globals_index_fx_rates_recheck_open_quotes_description"),
      },
    },
  ],
};

export const PricingPolicy: GlobalConfig = {
  slug: "pricing-policy",
  label: t("globals_index_pricing_policy_label"),
  admin: { group: t("globals_index_pricing_policy_group") },
  access: staffRead,
  fields: [
    {
      type: "row",
      fields: [
        {
          name: "targetMarginPct",
          type: "number",
          label: t("globals_index_pricing_policy_0_target_margin_pct_label"),
          defaultValue: 25,
          min: 0,
          max: 90,
          admin: {
            description: t("globals_index_pricing_policy_0_target_margin_pct_description"),
            placeholder: t("globals_index_pricing_policy_0_target_margin_pct_placeholder"),
          },
        },
        {
          name: "minMarginPct",
          type: "number",
          label: t("globals_index_pricing_policy_0_min_margin_pct_label"),
          defaultValue: 15,
          min: 0,
          max: 90,
          admin: {
            description: t("globals_index_pricing_policy_0_min_margin_pct_description"),
            placeholder: t("globals_index_pricing_policy_0_min_margin_pct_placeholder"),
          },
        },
        {
          name: "maxDiscountWithoutApprovalPct",
          type: "number",
          label: t("globals_index_pricing_policy_0_max_discount_without_approval_pct_label"),
          defaultValue: 3,
          min: 0,
          max: 50,
          admin: {
            description: t("globals_index_pricing_policy_0_max_discount_without_approval_pct_description"),
            placeholder: t("globals_index_pricing_policy_0_max_discount_without_approval_pct_placeholder"),
          },
        },
      ],
    },
    {
      type: "row",
      fields: [
        {
          name: "allocationDefault",
          type: "select",
          label: t("globals_index_pricing_policy_1_allocation_default_label"),
          defaultValue: "value",
          admin: {
            description: t("globals_index_pricing_policy_1_allocation_default_description"),
            placeholder: words(t("globals_index_pricing_policy_1_allocation_default_placeholder")),
          },
          options: [
            { label: t("globals_index_pricing_policy_1_allocation_default_options_value_label"), value: "value" },
            { label: t("globals_index_pricing_policy_1_allocation_default_options_qty_label"), value: "qty" },
            { label: t("globals_index_pricing_policy_1_allocation_default_options_lines_label"), value: "lines" },
          ],
        },
        {
          name: "roundingUSD",
          type: "number",
          label: t("globals_index_pricing_policy_1_rounding_usd_label"),
          defaultValue: 0.05,
          min: 0,
          admin: {
            description: t("globals_index_pricing_policy_1_rounding_usd_description"),
            placeholder: t("globals_index_pricing_policy_1_rounding_usd_placeholder"),
          },
        },
      ],
    },
    {
      name: "byStore",
      type: "array",
      label: t("globals_index_pricing_policy_by_store_label"),
      labels: {
        singular: t("globals_index_pricing_policy_by_store_labels_singular"),
        plural: t("globals_index_pricing_policy_by_store_labels_plural"),
      },
      admin: {
        description: t("globals_index_pricing_policy_by_store_description"),
      },
      fields: [
        {
          type: "row",
          fields: [
            {
              name: "store",
              type: "select",
              label: t("globals_index_pricing_policy_by_store_store_label"),
              options: STORE_OPTIONS,
              required: true,
              admin: {
                description: t("globals_index_pricing_policy_by_store_store_description"),
                placeholder: words(t("globals_index_pricing_policy_by_store_store_placeholder")),
              },
            },
            {
              name: "targetPct",
              type: "number",
              label: t("globals_index_pricing_policy_by_store_target_pct_label"),
              min: 0,
              max: 90,
              admin: {
                description: t("globals_index_pricing_policy_by_store_target_pct_description"),
                placeholder: t("globals_index_pricing_policy_by_store_target_pct_placeholder"),
              },
            },
            {
              name: "minPct",
              type: "number",
              label: t("globals_index_pricing_policy_by_store_min_pct_label"),
              min: 0,
              max: 90,
              admin: {
                description: t("globals_index_pricing_policy_by_store_min_pct_description"),
                placeholder: t("globals_index_pricing_policy_by_store_min_pct_placeholder"),
              },
            },
            {
              name: "maxDiscountPct",
              type: "number",
              label: t("globals_index_pricing_policy_by_store_max_discount_pct_label"),
              min: 0,
              max: 50,
              admin: {
                description: t("globals_index_pricing_policy_by_store_max_discount_pct_description"),
                placeholder: t("globals_index_pricing_policy_by_store_max_discount_pct_placeholder"),
              },
            },
          ],
        },
      ],
    },
    {
      name: "flags",
      type: "select",
      hasMany: true,
      label: t("globals_index_pricing_policy_flags_label"),
      admin: {
        description: t("globals_index_pricing_policy_flags_description"),
        placeholder: words(t("globals_index_pricing_policy_flags_placeholder")),
      },
      custom: {
        about: t("globals_index_pricing_policy_flags_custom_about"),
      },
      defaultValue: ["negative-profit", "below-min", "expired-price", "missing-cost"],
      options: [
        { label: t("globals_index_pricing_policy_flags_options_negative_profit_label"), value: "negative-profit" },
        { label: t("globals_index_pricing_policy_flags_options_below_min_label"), value: "below-min" },
        { label: t("globals_index_pricing_policy_flags_options_expired_price_label"), value: "expired-price" },
        { label: t("globals_index_pricing_policy_flags_options_missing_cost_label"), value: "missing-cost" },
        { label: t("globals_index_pricing_policy_flags_options_alternative_label"), value: "alternative" },
        { label: t("globals_index_pricing_policy_flags_options_advance_label"), value: "advance" },
      ],
    },
  ],
};

export const ApprovalRules: GlobalConfig = {
  slug: "approval-rules",
  label: t("globals_index_approval_rules_label"),
  admin: { group: t("globals_index_approval_rules_group") },
  access: staffRead,
  custom: { edit: { before: approvalRulesBefore } } satisfies CollectionSettings,
  fields: [
    {
      name: "rules",
      type: "array",
      label: t("globals_index_approval_rules_rules_label"),
      labels: {
        singular: t("globals_index_approval_rules_rules_labels_singular"),
        plural: t("globals_index_approval_rules_rules_labels_plural"),
      },
      admin: { description: t("globals_index_approval_rules_rules_description") },
      fields: [
        {
          type: "row",
          fields: [
            {
              name: "type",
              type: "text",
              label: t("globals_index_approval_rules_rules_0_type_label"),
              required: true,
              admin: {
                placeholder: t("globals_index_approval_rules_rules_0_type_placeholder"),
                description: t("globals_index_approval_rules_rules_0_type_description"),
              },
            },
            {
              name: "approvers",
              type: "relationship",
              label: t("globals_index_approval_rules_rules_0_approvers_label"),
              relationTo: "users",
              hasMany: true,
              admin: {
                description: t("globals_index_approval_rules_rules_0_approvers_description"),
                placeholder: words(t("globals_index_approval_rules_rules_0_approvers_placeholder")),
              },
            },
            {
              name: "approverRoles",
              type: "select",
              label: t("globals_index_approval_rules_rules_0_approver_roles_label"),
              hasMany: true,
              options: ROLE_OPTIONS,
              admin: {
                description: t("globals_index_approval_rules_rules_0_approver_roles_description"),
                placeholder: words(t("globals_index_approval_rules_rules_0_approver_roles_placeholder")),
              },
            },
          ],
        },
        {
          type: "row",
          fields: [
            {
              name: "twoPerson",
              type: "checkbox",
              label: t("globals_index_approval_rules_rules_1_two_person_label"),
              defaultValue: false,
              admin: {
                description: t("globals_index_approval_rules_rules_1_two_person_description"),
              },
              custom: {
                about: t("globals_index_approval_rules_rules_1_two_person_custom_about"),
              },
            },
            {
              name: "thresholdEGP",
              type: "number",
              min: 0,
              label: t("globals_index_approval_rules_rules_1_threshold_egp_label"),
              admin: {
                description: t("globals_index_approval_rules_rules_1_threshold_egp_description"),
                placeholder: t("globals_index_approval_rules_rules_1_threshold_egp_placeholder"),
              },
            },
            {
              name: "always",
              type: "checkbox",
              label: t("globals_index_approval_rules_rules_1_always_label"),
              defaultValue: true,
              admin: {
                description: t("globals_index_approval_rules_rules_1_always_description"),
              },
            },
          ],
        },
        {
          name: "note",
          type: "text",
          label: t("globals_index_approval_rules_rules_note_label"),
          localized: true,
          admin: {
            description: t("globals_index_approval_rules_rules_note_description"),
            placeholder: t("globals_index_approval_rules_rules_note_placeholder"),
          },
        },
      ],
    },
  ],
};

const switchRule = (label: Words, value: boolean, when: Record<string, unknown>): CollectionAction => ({
  label: asText(label),
  when,
  roles: ["management"],
  call: { path: "/automations/rule", body: { id: "$row.id", value } },
  done: value ? words(t("globals_index_switch_rule_done")) : words(t("globals_index_switch_rule_done_2")),
});

export const AutomationRules: GlobalConfig = {
  slug: "automation-rules",
  label: t("globals_index_automation_rules_label"),
  admin: { group: t("globals_index_automation_rules_group") },
  access: staffRead,
  fields: [
    {
      name: "rules",
      type: "array",
      label: t("globals_index_automation_rules_rules_label"),
      labels: {
        singular: t("globals_index_automation_rules_rules_labels_singular"),
        plural: t("globals_index_automation_rules_rules_labels_plural"),
      },
      admin: { description: t("globals_index_automation_rules_rules_description") },
      custom: {
        about: t("globals_index_automation_rules_rules_custom_about"),
        actions: [
          switchRule(t("globals_index_automation_rules_rules_custom_actions_0"), false, {
            enabled: { not_equals: false },
          }),
          switchRule(t("globals_index_automation_rules_rules_custom_actions_1"), true, { enabled: { equals: false } }),
        ],
      },
      fields: [
        {
          type: "row",
          fields: [
            {
              name: "name",
              type: "text",
              label: t("globals_index_automation_rules_rules_0_name_label"),
              localized: true,
              required: true,
              admin: {
                description: t("globals_index_automation_rules_rules_0_name_description"),
                placeholder: t("globals_index_automation_rules_rules_0_name_placeholder"),
              },
            },
            {
              name: "enabled",
              type: "checkbox",
              label: t("globals_index_automation_rules_rules_0_enabled_label"),
              defaultValue: true,
              admin: { description: t("globals_index_automation_rules_rules_0_enabled_description") },
            },
            {
              name: "mode",
              type: "select",
              label: t("globals_index_automation_rules_rules_0_mode_label"),
              defaultValue: "auto",
              admin: {
                description: t("globals_index_automation_rules_rules_0_mode_description"),
                placeholder: words(t("globals_index_automation_rules_rules_0_mode_placeholder")),
              },
              custom: {
                about: t("globals_index_automation_rules_rules_0_mode_custom_about"),
                ...tones({ auto: "success", "pre-approved": "info", prepare: "warning" }),
              },
              options: [
                { label: t("globals_index_automation_rules_rules_0_mode_options_auto_label"), value: "auto" },
                {
                  label: t("globals_index_automation_rules_rules_0_mode_options_pre_approved_label"),
                  value: "pre-approved",
                },
                { label: t("globals_index_automation_rules_rules_0_mode_options_prepare_label"), value: "prepare" },
              ],
            },
            {
              name: "usesAI",
              type: "checkbox",
              label: t("globals_index_automation_rules_rules_0_uses_ai_label"),
              defaultValue: false,
              admin: {
                description: t("globals_index_automation_rules_rules_0_uses_ai_description"),
              },
            },
          ],
        },
        {
          name: "state",
          type: "select",
          label: t("globals_index_automation_rules_rules_state_label"),
          options: [
            { value: "On", label: t("globals_index_automation_rules_rules_state_options_on_label") },
            { value: "Paused", label: t("globals_index_automation_rules_rules_state_options_paused_label") },
          ],
          virtual: true,
          admin: {
            readOnly: true,
            description: t("globals_index_automation_rules_rules_state_description"),
          },
          custom: tones({ On: "success", Paused: "neutral" }),
          hooks: {
            afterRead: [
              ({ siblingData }) => ((siblingData as { enabled?: unknown }).enabled === false ? "Paused" : "On"),
            ],
          },
        },
        {
          name: "aiReview",
          type: "text",
          label: t("globals_index_automation_rules_rules_ai_review_label"),
          virtual: true,
          admin: {
            readOnly: true,
            description: t("globals_index_automation_rules_rules_ai_review_description"),
          },
          hooks: {
            afterRead: [
              ({ siblingData, req }) => {
                const r = siblingData as { usesAI?: unknown; confidenceThreshold?: unknown };
                const pct = typeof r.confidenceThreshold === "number" ? Math.round(r.confidenceThreshold * 100) : null;
                const below =
                  pct === null ? "" : inLanguage(req, t("globals_index_automation_rules_after_read_below", { pct }));
                const ai = r.usesAI
                  ? inLanguage(req, t("globals_index_automation_rules_rules_ai_review_after_read_ai"))
                  : "";
                return [ai, below].filter(Boolean).join(" · ") || undefined;
              },
            ],
          },
        },
        {
          name: "trigger",
          type: "text",
          label: t("globals_index_automation_rules_rules_trigger_label"),
          localized: true,
          required: true,
          admin: {
            description: t("globals_index_automation_rules_rules_trigger_description"),
            placeholder: t("globals_index_automation_rules_rules_trigger_placeholder"),
          },
        },
        {
          name: "action",
          type: "textarea",
          label: t("globals_index_automation_rules_rules_action_label"),
          localized: true,
          required: true,
          admin: {
            description: t("globals_index_automation_rules_rules_action_description"),
            placeholder: t("globals_index_automation_rules_rules_action_placeholder"),
          },
        },
        {
          type: "row",
          fields: [
            {
              name: "owner",
              type: "text",
              label: t("globals_index_automation_rules_rules_5_owner_label"),
              admin: {
                description: t("globals_index_automation_rules_rules_5_owner_description"),
                placeholder: t("globals_index_automation_rules_rules_5_owner_placeholder"),
              },
            },
            {
              name: "due",
              type: "text",
              label: t("globals_index_automation_rules_rules_5_due_label"),
              localized: true,
              admin: {
                description: t("globals_index_automation_rules_rules_5_due_description"),
                placeholder: t("globals_index_automation_rules_rules_5_due_placeholder"),
              },
            },
          ],
        },
        {
          type: "row",
          fields: [
            {
              name: "approval",
              type: "text",
              label: t("globals_index_automation_rules_rules_6_approval_label"),
              localized: true,
              admin: {
                description: t("globals_index_automation_rules_rules_6_approval_description"),
                placeholder: t("globals_index_automation_rules_rules_6_approval_placeholder"),
              },
            },
            {
              name: "retry",
              type: "text",
              label: t("globals_index_automation_rules_rules_6_retry_label"),
              localized: true,
              admin: {
                description: t("globals_index_automation_rules_rules_6_retry_description"),
                placeholder: t("globals_index_automation_rules_rules_6_retry_placeholder"),
              },
            },
            {
              name: "stop",
              type: "text",
              localized: true,
              label: t("globals_index_automation_rules_rules_6_stop_label"),
              admin: {
                description: t("globals_index_automation_rules_rules_6_stop_description"),
                placeholder: t("globals_index_automation_rules_rules_6_stop_placeholder"),
              },
            },
          ],
        },
        {
          type: "row",
          fields: [
            {
              name: "confidenceThreshold",
              type: "number",
              label: t("globals_index_automation_rules_rules_7_confidence_threshold_label"),
              min: 0,
              max: 1,
              admin: {
                description: t("globals_index_automation_rules_rules_7_confidence_threshold_description"),
                placeholder: t("globals_index_automation_rules_rules_7_confidence_threshold_placeholder"),
              },
            },
            {
              name: "template",
              type: "text",
              label: t("globals_index_automation_rules_rules_7_template_label"),
              admin: {
                description: t("globals_index_automation_rules_rules_7_template_description"),
                placeholder: t("globals_index_automation_rules_rules_7_template_placeholder"),
              },
            },
          ],
        },
      ],
    },
  ],
};

export const MessageTemplates: GlobalConfig = {
  slug: "message-templates",
  label: t("globals_index_message_templates_label"),
  admin: { group: t("globals_index_message_templates_group") },
  access: staffRead,
  fields: [
    {
      name: "templates",
      type: "array",
      label: t("globals_index_message_templates_templates_label"),
      labels: {
        singular: t("globals_index_message_templates_templates_labels_singular"),
        plural: t("globals_index_message_templates_templates_labels_plural"),
      },
      admin: {
        description: t("globals_index_message_templates_templates_description"),
      },
      fields: [
        {
          type: "row",
          fields: [
            {
              name: "key",
              type: "text",
              label: t("globals_index_message_templates_templates_0_key_label"),
              required: true,
              admin: {
                placeholder: t("globals_index_message_templates_templates_0_key_placeholder"),
                description: t("globals_index_message_templates_templates_0_key_description"),
              },
            },
            {
              name: "name",
              type: "text",
              label: t("globals_index_message_templates_templates_0_name_label"),
              localized: true,
              required: true,
              admin: {
                description: t("globals_index_message_templates_templates_0_name_description"),
                placeholder: t("globals_index_message_templates_templates_0_name_placeholder"),
              },
            },
            {
              name: "channel",
              type: "select",
              label: t("globals_index_message_templates_templates_0_channel_label"),
              options: [
                { value: "Email", label: t("globals_index_message_templates_templates_0_channel_options_email_label") },
                {
                  value: "WhatsApp",
                  label: t("globals_index_message_templates_templates_0_channel_options_whats_app_label"),
                },
                { value: "SMS", label: t("globals_index_message_templates_templates_0_channel_options_sms_label") },
              ],
              defaultValue: "Email",
              admin: {
                description: t("globals_index_message_templates_templates_0_channel_description"),
                placeholder: words(t("globals_index_message_templates_templates_0_channel_placeholder")),
              },
            },
          ],
        },
        {
          name: "subject",
          type: "text",
          label: t("globals_index_message_templates_templates_subject_label"),
          admin: {
            description: t("globals_index_message_templates_templates_subject_description"),
            placeholder: t("globals_index_message_templates_templates_subject_placeholder"),
          },
        },
        {
          name: "body",
          type: "textarea",
          label: t("globals_index_message_templates_templates_body_label"),
          admin: {
            description: t("globals_index_message_templates_templates_body_description"),
            placeholder: t("globals_index_message_templates_templates_body_placeholder"),
          },
          custom: {
            about: t("globals_index_message_templates_templates_body_custom_about"),
          },
        },
        {
          name: "subjectAr",
          type: "text",
          label: t("globals_index_message_templates_templates_subject_ar_label"),
          admin: {
            description: t("globals_index_message_templates_templates_subject_ar_description"),
            placeholder: t("globals_index_message_templates_templates_subject_ar_placeholder"),
          },
        },
        {
          name: "bodyAr",
          type: "textarea",
          label: t("globals_index_message_templates_templates_body_ar_label"),
          admin: {
            description: t("globals_index_message_templates_templates_body_ar_description"),
            placeholder: t("globals_index_message_templates_templates_body_ar_placeholder"),
          },
        },
        {
          type: "row",
          fields: [
            {
              name: "status",
              type: "select",
              label: t("globals_index_message_templates_templates_5_status_label"),
              defaultValue: "Draft",
              options: [
                { value: "Draft", label: t("globals_index_message_templates_templates_5_status_options_draft_label") },
                {
                  value: "Approved",
                  label: t("globals_index_message_templates_templates_5_status_options_approved_label"),
                },
                {
                  value: "Retired",
                  label: t("globals_index_message_templates_templates_5_status_options_retired_label"),
                },
              ],
              admin: {
                description: t("globals_index_message_templates_templates_5_status_description"),
                placeholder: words(t("globals_index_message_templates_templates_5_status_placeholder")),
              },
              custom: {
                about: t("globals_index_message_templates_templates_5_status_custom_about"),
              },
            },
            {
              name: "version",
              type: "number",
              label: t("globals_index_message_templates_templates_5_version_label"),
              min: 1,
              defaultValue: 1,
              admin: {
                description: t("globals_index_message_templates_templates_5_version_description"),
                placeholder: t("globals_index_message_templates_templates_5_version_placeholder"),
              },
            },
            {
              name: "approvedBy",
              type: "relationship",
              label: t("globals_index_message_templates_templates_5_approved_by_label"),
              relationTo: "users",
              admin: {
                description: t("globals_index_message_templates_templates_5_approved_by_description"),
                placeholder: words(t("globals_index_message_templates_templates_5_approved_by_placeholder")),
              },
            },
          ],
        },
        {
          name: "neverIncludeClientIdentity",
          type: "checkbox",
          defaultValue: false,
          label: t("globals_index_message_templates_templates_never_include_client_identity_label"),
          admin: {
            description: t("globals_index_message_templates_templates_never_include_client_identity_description"),
          },
        },
      ],
    },
  ],
};

const MAILBOXES = ["Outlook mailbox", "Gmail mailbox"];

const KIND_AR: Record<string, string> = {
  "Outlook mailbox": "صندوق بريد Outlook",
  "Gmail mailbox": "صندوق بريد Gmail",
  "Website form": "نموذج الموقع",
  WhatsApp: "WhatsApp",
  "AI extraction": "الاستخراج بالذكاء الاصطناعي",
  "E-invoicing (tax authority)": "الفاتورة الإلكترونية (مصلحة الضرائب)",
  "Document storage": "تخزين المستندات",
  Odoo: "Odoo",
};

type Pair = { en: string; ar: string };
const ABOUT: Record<string, { title?: Pair; about: Pair }> = {
  "Outlook mailbox": {
    about: t("globals_index_about_outlook_mailbox_about"),
  },
  "Gmail mailbox": {
    about: t("globals_index_about_gmail_mailbox_about"),
  },
  "Website form": {
    title: t("globals_index_about_website_form_title"),
    about: t("globals_index_about_website_form_about"),
  },
  WhatsApp: {
    about: t("globals_index_about_whats_app_about"),
  },
  "E-invoicing (tax authority)": {
    title: t("globals_index_about_e_invoicing_tax_authority_title"),
    about: t("globals_index_about_e_invoicing_tax_authority_about"),
  },
  "AI extraction": {
    about: t("globals_index_about_ai_extraction_about"),
  },
  "Document storage": {
    title: t("globals_index_about_document_storage_title"),
    about: t("globals_index_about_document_storage_about"),
  },
  Odoo: {
    about: t("globals_index_about_odoo_about"),
  },
};

type Row = Record<string, unknown>;
const kindOf = (row: unknown) => {
  const kind = (row as Row | undefined)?.kind;
  return typeof kind === "string" ? kind : "";
};

const fromRow = <F extends Field>(field: F, compute: (row: Row, req: PayloadRequest) => unknown): F =>
  ({
    ...field,
    virtual: true,
    admin: { ...field.admin, readOnly: true },
    hooks: {
      afterRead: [
        ({ siblingData, req }: { siblingData?: Row; req: PayloadRequest }) => compute(siblingData ?? {}, req),
      ],
    },
  }) as F;

const expiryTones = [
  { when: { expiresInDays: { less_than: 0 } }, tone: "error" as const },
  { when: { expiresInDays: { less_than: 30 } }, tone: "warning" as const },
];

const connectionFields: Field[] = [
  {
    type: "row",
    fields: [
      {
        name: "kind",
        type: "select",
        label: t("globals_index_connection_fields_0_kind_label"),
        required: true,
        admin: {
          description: t("globals_index_connection_fields_0_kind_description"),
          placeholder: words(t("globals_index_connection_fields_0_kind_placeholder")),
        },
        options: [
          ...choices(MAILBOXES, { "Outlook mailbox": "صندوق بريد Outlook", "Gmail mailbox": "صندوق بريد Gmail" }),
          { value: "Website form", label: t("globals_index_connection_fields_0_kind_options_website_form_label") },
          { value: "WhatsApp", label: t("globals_index_connection_fields_0_kind_options_whats_app_label") },
          { value: "AI extraction", label: t("globals_index_connection_fields_0_kind_options_ai_extraction_label") },
          {
            value: "E-invoicing (tax authority)",
            label: t("globals_index_connection_fields_0_kind_options_e_invoicing_tax_authority_label"),
          },
          {
            value: "Document storage",
            label: t("globals_index_connection_fields_0_kind_options_document_storage_label"),
          },
          { value: "Odoo", label: t("globals_index_connection_fields_0_kind_options_odoo_label") },
        ],
      },
      {
        name: "account",
        type: "text",
        label: t("globals_index_connection_fields_0_account_label"),
        admin: {
          placeholder: t("globals_index_connection_fields_0_account_placeholder"),
          description: t("globals_index_connection_fields_0_account_description"),
        },
      },
      {
        name: "status",
        type: "select",
        label: t("globals_index_connection_fields_0_status_label"),
        options: [
          { value: "Connected", label: t("globals_index_connection_fields_0_status_options_connected_label") },
          { value: "Token expired", label: t("globals_index_connection_fields_0_status_options_token_expired_label") },
          { value: "To connect", label: t("globals_index_connection_fields_0_status_options_to_connect_label") },
          { value: "Sandbox", label: t("globals_index_connection_fields_0_status_options_sandbox_label") },
          { value: "Staging", label: t("globals_index_connection_fields_0_status_options_staging_label") },
          { value: "Manual", label: t("globals_index_connection_fields_0_status_options_manual_label") },
          { value: "Disabled", label: t("globals_index_connection_fields_0_status_options_disabled_label") },
        ],
        defaultValue: "To connect",
        admin: {
          description: t("globals_index_connection_fields_0_status_description"),
          placeholder: words(t("globals_index_connection_fields_0_status_placeholder")),
        },
        custom: tones({
          Connected: "success",
          "Token expired": "error",
          "To connect": "warning",
          Sandbox: "info",
          Staging: "info",
          Manual: "neutral",
          Disabled: "neutral",
        }),
      },
    ],
  },
  {
    type: "row",
    fields: [
      {
        name: "lastSyncAt",
        type: "date",
        label: t("globals_index_connection_fields_1_last_sync_at_label"),
        admin: {
          date: { pickerAppearance: "dayAndTime" },
          description: t("globals_index_connection_fields_1_last_sync_at_description"),
        },
      },
      {
        name: "pollEveryMinutes",
        type: "number",
        label: t("globals_index_connection_fields_1_poll_every_minutes_label"),
        min: 1,
        admin: {
          description: t("globals_index_connection_fields_1_poll_every_minutes_description"),
          placeholder: t("globals_index_connection_fields_1_poll_every_minutes_placeholder"),
        },
      },
      {
        name: "tokenExpiresAt",
        type: "date",
        label: t("globals_index_connection_fields_1_token_expires_at_label"),
        admin: { description: t("globals_index_connection_fields_1_token_expires_at_description") },
        custom: { toneWhen: expiryTones },
      },
      fromRow(
        {
          name: "expiresInDays",
          type: "number",
          label: t("globals_index_connection_fields_1_3_label"),
          admin: {
            description: t("globals_index_connection_fields_1_3_description"),
          },
          custom: { ...formats.days(), toneWhen: expiryTones },
        },
        ({ tokenExpiresAt: at }) =>
          typeof at === "string" && at ? Math.round((new Date(at).getTime() - TODAY.getTime()) / DAY) : null,
      ),
    ],
  },
  {
    type: "row",
    fields: [
      {
        name: "emailsImported",
        type: "number",
        label: t("globals_index_connection_fields_2_emails_imported_label"),
        min: 0,
        admin: {
          description: t("globals_index_connection_fields_2_emails_imported_description"),
          placeholder: t("globals_index_connection_fields_2_emails_imported_placeholder"),
        },
      },
      {
        name: "modules",
        type: "text",
        label: t("globals_index_connection_fields_2_modules_label"),
        admin: {
          description: t("globals_index_connection_fields_2_modules_description"),
          placeholder: t("globals_index_connection_fields_2_modules_placeholder"),
        },
      },
    ],
  },
  {
    name: "notes",
    type: "text",
    label: t("globals_index_connection_fields_notes_label"),
    localized: true,
    admin: {
      description: t("globals_index_connection_fields_notes_description"),
      placeholder: t("globals_index_connection_fields_notes_placeholder"),
    },
  },
  fromRow(
    {
      name: "title",
      type: "text",
      label: t("globals_index_connection_fields_4_label"),
      admin: { description: t("globals_index_connection_fields_4_description") },
    },
    (row, req) => {
      const kind = kindOf(row);
      return inLanguage(req, ABOUT[kind]?.title ?? { en: kind, ar: KIND_AR[kind] ?? kind });
    },
  ),
  fromRow(
    {
      name: "about",
      type: "text",
      label: t("globals_index_connection_fields_5_label"),
      admin: { description: t("globals_index_connection_fields_5_description") },
    },
    (row, req) => {
      const about = ABOUT[kindOf(row)]?.about;
      return about && inLanguage(req, about);
    },
  ),
  fromRow(
    {
      name: "poll",
      type: "text",
      label: t("globals_index_connection_fields_6_label"),
      admin: {
        description: t("globals_index_connection_fields_6_description"),
      },
    },
    (row, req) =>
      typeof row.pollEveryMinutes === "number"
        ? inLanguage(req, t("globals_index_connection_fields", { pollEveryMinutes: row.pollEveryMinutes }))
        : undefined,
  ),
  fromRow(
    {
      name: "received",
      type: "number",
      label: t("globals_index_connection_fields_7_label"),
      admin: {
        description: t("globals_index_connection_fields_7_description"),
      },
    },
    async (row, req) => {
      if (row.emailsImported == null) return null;
      const or: Row[] = [];
      if (typeof row.account === "string" && row.account) or.push({ mailbox: { equals: row.account } });
      if (row.kind === "Website form") or.push({ channel: { equals: "Website form" } });
      const live = or.length
        ? (await req.payload.count({ collection: "intake-messages" as never, where: { or } as never })).totalDocs
        : 0;
      return (Number(row.emailsImported) || 0) + live;
    },
  ),
];

const reconnect = (kind: string, provider: string): CollectionAction => ({
  label: words(t("globals_index_reconnect_label")),
  main: true,
  when: { kind: { equals: kind }, status: { in: ["Token expired", "To connect"] } },
  roles: ["management", "operations", "office-admin"],
  call: { path: "/integrations/reconnect", body: { id: "$row.id" } },
  confirm: {
    heading: words(t("globals_index_reconnect_confirm_heading")),
    text: words(t("globals_index_reconnect_confirm_text", { provider })),
    label: words(t("globals_index_reconnect_confirm_label")),
  },
  reply: true,
});

const connectionsWhere = (
  name: string,
  label: Words,
  keep: (row: unknown) => boolean,
  actions: CollectionAction[],
): Field =>
  ({
    name,
    type: "array",
    label,
    virtual: true,
    admin: { readOnly: true, hidden: true },
    custom: { actions },
    fields: connectionFields,
    hooks: {
      afterRead: [
        ({ siblingData }: { siblingData?: Row }) =>
          ((siblingData?.connections as unknown[] | undefined) ?? []).filter(keep),
      ],
    },
  }) as Field;

export const Integrations: GlobalConfig = {
  slug: "integrations",
  label: t("globals_index_integrations_label"),
  admin: { group: t("globals_index_integrations_group") },
  access: staffRead,
  fields: [
    {
      name: "connections",
      type: "array",
      label: t("globals_index_integrations_connections_label"),
      labels: {
        singular: t("globals_index_integrations_connections_labels_singular"),
        plural: t("globals_index_integrations_connections_labels_plural"),
      },
      admin: {
        description: t("globals_index_integrations_connections_description"),
      },
      fields: connectionFields,
    },
    connectionsWhere("mailboxes", t("globals_index_integrations_1"), (c) => MAILBOXES.includes(kindOf(c)), [
      reconnect("Outlook mailbox", "Microsoft 365"),
      reconnect("Gmail mailbox", "Google"),
    ]),
    connectionsWhere("channels", t("globals_index_integrations_2"), (c) => !MAILBOXES.includes(kindOf(c)), [
      {
        label: words(t("globals_index_integrations_2_label")),
        when: { kind: { equals: "E-invoicing (tax authority)" } },
        href: "/automations",
      },
    ]),
    {
      name: "emailImport",
      type: "group",
      label: t("globals_index_integrations_email_import_label"),
      admin: {
        description: t("globals_index_integrations_email_import_description"),
      },
      fields: [
        {
          type: "row",
          fields: [
            {
              name: "days",
              type: "number",
              label: t("globals_index_integrations_email_import_0_days_label"),
              min: 1,
              defaultValue: 90,
              admin: {
                description: t("globals_index_integrations_email_import_0_days_description"),
                placeholder: t("globals_index_integrations_email_import_0_days_placeholder"),
              },
            },
            {
              name: "status",
              type: "select",
              label: t("globals_index_integrations_email_import_0_status_label"),
              options: [
                {
                  value: "Not started",
                  label: t("globals_index_integrations_email_import_0_status_options_not_started_label"),
                },
                {
                  value: "Dry run ready",
                  label: t("globals_index_integrations_email_import_0_status_options_dry_run_ready_label"),
                },
                {
                  value: "Approved",
                  label: t("globals_index_integrations_email_import_0_status_options_approved_label"),
                },
                {
                  value: "Running",
                  label: t("globals_index_integrations_email_import_0_status_options_running_label"),
                },
                { value: "Done", label: t("globals_index_integrations_email_import_0_status_options_done_label") },
              ],
              defaultValue: "Not started",
              admin: {
                description: t("globals_index_integrations_email_import_0_status_description"),
                placeholder: words(t("globals_index_integrations_email_import_0_status_placeholder")),
              },
            },
          ],
        },
        {
          type: "row",
          fields: [
            {
              name: "scanned",
              type: "number",
              label: t("globals_index_integrations_email_import_1_scanned_label"),
              min: 0,
              admin: {
                description: t("globals_index_integrations_email_import_1_scanned_description"),
                placeholder: t("globals_index_integrations_email_import_1_scanned_placeholder"),
              },
            },
            {
              name: "rfqThreads",
              type: "number",
              label: t("globals_index_integrations_email_import_1_rfq_threads_label"),
              min: 0,
              admin: {
                description: t("globals_index_integrations_email_import_1_rfq_threads_description"),
                placeholder: t("globals_index_integrations_email_import_1_rfq_threads_placeholder"),
              },
            },
            {
              name: "duplicates",
              type: "number",
              label: t("globals_index_integrations_email_import_1_duplicates_label"),
              min: 0,
              admin: {
                description: t("globals_index_integrations_email_import_1_duplicates_description"),
                placeholder: t("globals_index_integrations_email_import_1_duplicates_placeholder"),
              },
            },
            {
              name: "exceptions",
              type: "number",
              label: t("globals_index_integrations_email_import_1_exceptions_label"),
              min: 0,
              admin: {
                description: t("globals_index_integrations_email_import_1_exceptions_description"),
                placeholder: t("globals_index_integrations_email_import_1_exceptions_placeholder"),
              },
            },
            {
              name: "confidential",
              type: "number",
              min: 0,
              label: t("globals_index_integrations_email_import_1_confidential_label"),
              admin: {
                description: t("globals_index_integrations_email_import_1_confidential_description"),
                placeholder: t("globals_index_integrations_email_import_1_confidential_placeholder"),
              },
            },
          ],
        },
        {
          name: "approvedBy",
          type: "relationship",
          label: t("globals_index_integrations_email_import_approved_by_label"),
          relationTo: "users",
          access: { update: ({ req }) => req.user?.role === "management" },
          admin: {
            description: t("globals_index_integrations_email_import_approved_by_description"),
            placeholder: words(t("globals_index_integrations_email_import_approved_by_placeholder")),
          },
        },
        {
          name: "excludeConfidential",
          type: "checkbox",
          label: t("globals_index_integrations_email_import_exclude_confidential_label"),
          defaultValue: true,
          admin: {
            description: t("globals_index_integrations_email_import_exclude_confidential_description"),
          },
        },
      ],
    },
    {
      name: "migration",
      type: "array",
      label: t("globals_index_integrations_migration_label"),
      labels: {
        singular: t("globals_index_integrations_migration_labels_singular"),
        plural: t("globals_index_integrations_migration_labels_plural"),
      },
      admin: {
        description: t("globals_index_integrations_migration_description"),
      },
      fields: [
        {
          type: "row",
          fields: [
            {
              name: "part",
              type: "text",
              label: t("globals_index_integrations_migration_0_part_label"),
              localized: true,
              required: true,
              admin: {
                description: t("globals_index_integrations_migration_0_part_description"),
                placeholder: t("globals_index_integrations_migration_0_part_placeholder"),
              },
            },
            {
              name: "odooModel",
              type: "text",
              label: t("globals_index_integrations_migration_0_odoo_model_label"),
              admin: {
                description: t("globals_index_integrations_migration_0_odoo_model_description"),
                placeholder: t("globals_index_integrations_migration_0_odoo_model_placeholder"),
              },
            },
          ],
        },
        {
          type: "row",
          fields: [
            {
              name: "inOdoo",
              type: "number",
              min: 0,
              label: t("globals_index_integrations_migration_1_in_odoo_label"),
              admin: {
                description: t("globals_index_integrations_migration_1_in_odoo_description"),
                placeholder: t("globals_index_integrations_migration_1_in_odoo_placeholder"),
              },
            },
            {
              name: "moved",
              type: "number",
              label: t("globals_index_integrations_migration_1_moved_label"),
              min: 0,
              admin: {
                description: t("globals_index_integrations_migration_1_moved_description"),
                placeholder: t("globals_index_integrations_migration_1_moved_placeholder"),
              },
            },
            {
              name: "checked",
              type: "number",
              label: t("globals_index_integrations_migration_1_checked_label"),
              min: 0,
              admin: {
                description: t("globals_index_integrations_migration_1_checked_description"),
                placeholder: t("globals_index_integrations_migration_1_checked_placeholder"),
              },
            },
          ],
        },
        {
          name: "status",
          type: "select",
          label: t("globals_index_integrations_migration_status_label"),
          defaultValue: "Not started",
          options: [
            { value: "Not started", label: t("globals_index_integrations_migration_status_options_not_started_label") },
            { value: "Moving", label: t("globals_index_integrations_migration_status_options_moving_label") },
            { value: "Checking", label: t("globals_index_integrations_migration_status_options_checking_label") },
            { value: "Done", label: t("globals_index_integrations_migration_status_options_done_label") },
          ],
          custom: tones({ "Not started": "neutral", Moving: "info", Checking: "warning", Done: "success" }),
          admin: {
            description: t("globals_index_integrations_migration_status_description"),
            placeholder: words(t("globals_index_integrations_migration_status_placeholder")),
          },
        },
        {
          name: "note",
          type: "text",
          label: t("globals_index_integrations_migration_note_label"),
          localized: true,
          admin: {
            description: t("globals_index_integrations_migration_note_description"),
            placeholder: t("globals_index_integrations_migration_note_placeholder"),
          },
        },
      ],
    },
    {
      name: "backups",
      type: "group",
      label: t("globals_index_integrations_backups_label"),
      admin: {
        description: t("globals_index_integrations_backups_description"),
      },
      fields: [
        {
          type: "row",
          fields: [
            {
              name: "schedule",
              type: "text",
              label: t("globals_index_integrations_backups_0_schedule_label"),
              defaultValue: "Daily 02:00 Cairo",
              admin: {
                description: t("globals_index_integrations_backups_0_schedule_description"),
                placeholder: t("globals_index_integrations_backups_0_schedule_placeholder"),
              },
            },
            {
              name: "locations",
              type: "number",
              label: t("globals_index_integrations_backups_0_locations_label"),
              min: 1,
              defaultValue: 3,
              admin: {
                description: t("globals_index_integrations_backups_0_locations_description"),
                placeholder: t("globals_index_integrations_backups_0_locations_placeholder"),
              },
            },
            {
              name: "retentionDays",
              type: "number",
              label: t("globals_index_integrations_backups_0_retention_days_label"),
              min: 1,
              defaultValue: 30,
              admin: {
                description: t("globals_index_integrations_backups_0_retention_days_description"),
                placeholder: t("globals_index_integrations_backups_0_retention_days_placeholder"),
              },
            },
          ],
        },
        {
          type: "row",
          fields: [
            {
              name: "lastBackupAt",
              type: "date",
              label: t("globals_index_integrations_backups_1_last_backup_at_label"),
              admin: {
                date: { pickerAppearance: "dayAndTime" },
                description: t("globals_index_integrations_backups_1_last_backup_at_description"),
              },
            },
            {
              name: "restoreTestedAt",
              type: "date",
              label: t("globals_index_integrations_backups_1_restore_tested_at_label"),
              admin: {
                description: t("globals_index_integrations_backups_1_restore_tested_at_description"),
              },
            },
            {
              name: "stagingRefreshedAt",
              type: "date",
              label: t("globals_index_integrations_backups_1_staging_refreshed_at_label"),
              admin: {
                date: { pickerAppearance: "dayAndTime" },
                description: t("globals_index_integrations_backups_1_staging_refreshed_at_description"),
              },
            },
          ],
        },
      ],
    },
  ],
};

const CAIRO = {
  timeZone: "Africa/Cairo",
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
} as const;
const cairo = { en: new Intl.DateTimeFormat("en-GB", CAIRO), ar: new Intl.DateTimeFormat("ar-u-nu-latn", CAIRO) };
const cairoText = (v: unknown, req?: { locale?: unknown }) =>
  typeof v === "string" && v ? cairo[req?.locale === "ar" ? "ar" : "en"].format(new Date(v)) : "";

export const OnCallRoster: GlobalConfig = {
  slug: "on-call-roster",
  label: t("globals_index_on_call_roster_label"),
  admin: { group: t("globals_index_on_call_roster_group") },
  access: { read: loggedIn, update: ({ req }) => ["management", "office-admin"].includes(String(req.user?.role)) },
  fields: [
    {
      name: "shifts",
      type: "array",
      label: t("globals_index_on_call_roster_shifts_label"),
      labels: {
        singular: t("globals_index_on_call_roster_shifts_labels_singular"),
        plural: t("globals_index_on_call_roster_shifts_labels_plural"),
      },
      admin: {
        description: t("globals_index_on_call_roster_shifts_description"),
      },
      custom: {
        actions: [
          {
            label: words(t("globals_index_on_call_roster_shifts_custom_actions_label")),
            roles: ["management", "office-admin"],
            call: { path: "/roles/roster", body: { id: "$row.id" } },
            fields: [
              {
                type: "relationship",
                relationTo: "users",
                name: "user",
                label: words(t("globals_index_on_call_roster_shifts_custom_actions_user_label")),
                required: true,
                defaultValue: "$row.user.id",
              },
              {
                type: "relationship",
                relationTo: "users",
                name: "backup",
                label: words(t("globals_index_on_call_roster_shifts_custom_actions_backup_label")),
                defaultValue: "$row.backup.id",
              },
            ],
            done: words(t("globals_index_on_call_roster_shifts_custom_actions_done")),
          },
        ] satisfies CollectionAction[],
      },
      fields: [
        {
          type: "row",
          fields: [
            {
              name: "from",
              type: "date",
              label: t("globals_index_on_call_roster_shifts_0_from_label"),
              required: true,
              admin: {
                date: { pickerAppearance: "dayAndTime" },
                description: t("globals_index_on_call_roster_shifts_0_from_description"),
              },
            },
            {
              name: "to",
              type: "date",
              label: t("globals_index_on_call_roster_shifts_0_to_label"),
              required: true,
              admin: {
                date: { pickerAppearance: "dayAndTime" },
                description: t("globals_index_on_call_roster_shifts_0_to_description"),
              },
            },
            {
              name: "user",
              type: "relationship",
              relationTo: "users",
              required: true,
              label: t("globals_index_on_call_roster_shifts_0_user_label"),
              admin: {
                description: t("globals_index_on_call_roster_shifts_0_user_description"),
                placeholder: words(t("globals_index_on_call_roster_shifts_0_user_placeholder")),
              },
            },
            {
              name: "backup",
              type: "relationship",
              label: t("globals_index_on_call_roster_shifts_0_backup_label"),
              relationTo: "users",
              admin: {
                description: t("globals_index_on_call_roster_shifts_0_backup_description"),
                placeholder: words(t("globals_index_on_call_roster_shifts_0_backup_placeholder")),
              },
            },
          ],
        },
        fromRow(
          {
            name: "now",
            type: "checkbox",
            label: t("globals_index_on_call_roster_shifts_1_label"),
            admin: { description: t("globals_index_on_call_roster_shifts_1_description") },
          },
          ({ from, to }) => new Date(String(from)) <= TODAY && TODAY < new Date(String(to)),
        ),
        fromRow(
          {
            name: "shift",
            type: "text",
            label: t("globals_index_on_call_roster_shifts_2_label"),
            admin: { description: t("globals_index_on_call_roster_shifts_2_description") },
            custom: { toneWhen: [{ when: { now: { equals: true } }, tone: "primary" }] },
          },
          ({ from, to }, req) => `${cairoText(from, req)} → ${cairoText(to, req)}`,
        ),
      ],
    },
    {
      name: "escalateAfterMinutes",
      type: "number",
      label: t("globals_index_on_call_roster_escalate_after_minutes_label"),
      min: 1,
      defaultValue: 15,
      admin: {
        description: t("globals_index_on_call_roster_escalate_after_minutes_description"),
        placeholder: t("globals_index_on_call_roster_escalate_after_minutes_placeholder"),
      },
    },
    {
      name: "seniorContacts",
      type: "array",
      label: t("globals_index_on_call_roster_senior_contacts_label"),
      admin: { description: t("globals_index_on_call_roster_senior_contacts_description") },
      fields: [
        {
          name: "user",
          type: "relationship",
          label: t("globals_index_on_call_roster_senior_contacts_user_label"),
          relationTo: "users",
          required: true,
          admin: {
            description: t("globals_index_on_call_roster_senior_contacts_user_description"),
            placeholder: words(t("globals_index_on_call_roster_senior_contacts_user_placeholder")),
          },
        },
      ],
    },
  ],
};

export const USAGE_SOURCES = [
  "AI log: reading",
  "AI log: questions",
  "AI log: briefings",
  "Inbox",
  "Support log",
  "Change requests",
] as const;

export const ServiceUsage: GlobalConfig = {
  slug: "service-usage",
  label: t("globals_index_service_usage_label"),
  admin: { group: t("globals_index_service_usage_group") },
  access: staffRead,
  fields: [
    {
      name: "plan",
      type: "array",
      label: t("globals_index_service_usage_plan_label"),
      labels: {
        singular: t("globals_index_service_usage_plan_labels_singular"),
        plural: t("globals_index_service_usage_plan_labels_plural"),
      },
      admin: {
        description: t("globals_index_service_usage_plan_description"),
      },
      fields: [
        {
          type: "row",
          fields: [
            {
              name: "line",
              type: "select",
              label: t("globals_index_service_usage_plan_0_line_label"),
              required: true,
              options: [
                { value: "AI usage", label: t("globals_index_service_usage_plan_0_line_options_ai_usage_label") },
                { value: "Hosting", label: t("globals_index_service_usage_plan_0_line_options_hosting_label") },
                {
                  value: "Support & care",
                  label: t("globals_index_service_usage_plan_0_line_options_support_care_label"),
                },
                {
                  value: "Continuous improvement",
                  label: t("globals_index_service_usage_plan_0_line_options_continuous_improvement_label"),
                },
              ],
              admin: {
                description: t("globals_index_service_usage_plan_0_line_description"),
                placeholder: words(t("globals_index_service_usage_plan_0_line_placeholder")),
              },
            },
            {
              name: "measure",
              type: "text",
              label: t("globals_index_service_usage_plan_0_measure_label"),
              localized: true,
              required: true,
              admin: {
                description: t("globals_index_service_usage_plan_0_measure_description"),
                placeholder: t("globals_index_service_usage_plan_0_measure_placeholder"),
              },
            },
          ],
        },
        {
          type: "row",
          fields: [
            {
              name: "source",
              type: "select",
              label: t("globals_index_service_usage_plan_1_source_label"),
              required: true,
              options: choices(USAGE_SOURCES, {
                "AI log: reading": "سجل الذكاء الاصطناعي: القراءة",
                "AI log: questions": "سجل الذكاء الاصطناعي: الأسئلة",
                "AI log: briefings": "سجل الذكاء الاصطناعي: الملخصات",
                Inbox: "صندوق الوارد",
                "Support log": "سجل الدعم",
                "Change requests": "طلبات التغيير",
              }),
              admin: {
                description: t("globals_index_service_usage_plan_1_source_description"),
                placeholder: words(t("globals_index_service_usage_plan_1_source_placeholder")),
              },
            },
            {
              name: "fullUse",
              type: "number",
              min: 0,
              required: true,
              label: t("globals_index_service_usage_plan_1_full_use_label"),
              admin: {
                description: t("globals_index_service_usage_plan_1_full_use_description"),
                placeholder: t("globals_index_service_usage_plan_1_full_use_placeholder"),
              },
            },
            {
              name: "earlier",
              type: "number",
              min: 0,
              defaultValue: 0,
              label: t("globals_index_service_usage_plan_1_earlier_label"),
              admin: {
                description: t("globals_index_service_usage_plan_1_earlier_description"),
                placeholder: t("globals_index_service_usage_plan_1_earlier_placeholder"),
              },
            },
          ],
        },
      ],
    },
    {
      name: "support",
      type: "array",
      label: t("globals_index_service_usage_support_label"),
      labels: {
        singular: t("globals_index_service_usage_support_labels_singular"),
        plural: t("globals_index_service_usage_support_labels_plural"),
      },
      admin: {
        description: t("globals_index_service_usage_support_description"),
      },
      fields: [
        {
          type: "row",
          fields: [
            {
              name: "date",
              type: "date",
              label: t("globals_index_service_usage_support_0_date_label"),
              required: true,
              admin: { description: t("globals_index_service_usage_support_0_date_description") },
            },
            {
              name: "hours",
              type: "number",
              label: t("globals_index_service_usage_support_0_hours_label"),
              min: 0,
              required: true,
              admin: {
                step: 0.5,
                description: t("globals_index_service_usage_support_0_hours_description"),
                placeholder: t("globals_index_service_usage_support_0_hours_placeholder"),
              },
            },
            {
              name: "kind",
              type: "select",
              label: t("globals_index_service_usage_support_0_kind_label"),
              options: [
                { value: "Fix", label: t("globals_index_service_usage_support_0_kind_options_fix_label") },
                { value: "Update", label: t("globals_index_service_usage_support_0_kind_options_update_label") },
                {
                  value: "Security patch",
                  label: t("globals_index_service_usage_support_0_kind_options_security_patch_label"),
                },
                { value: "Question", label: t("globals_index_service_usage_support_0_kind_options_question_label") },
                { value: "Training", label: t("globals_index_service_usage_support_0_kind_options_training_label") },
              ],
              custom: tones({
                Fix: "warning",
                Update: "info",
                "Security patch": "error",
                Question: "neutral",
                Training: "success",
              }),
              admin: {
                description: t("globals_index_service_usage_support_0_kind_description"),
                placeholder: words(t("globals_index_service_usage_support_0_kind_placeholder")),
              },
            },
          ],
        },
        {
          name: "topic",
          type: "text",
          label: t("globals_index_service_usage_support_topic_label"),
          localized: true,
          required: true,
          admin: {
            description: t("globals_index_service_usage_support_topic_description"),
            placeholder: t("globals_index_service_usage_support_topic_placeholder"),
          },
        },
      ],
    },
    {
      name: "changes",
      type: "array",
      label: t("globals_index_service_usage_changes_label"),
      labels: {
        singular: t("globals_index_service_usage_changes_labels_singular"),
        plural: t("globals_index_service_usage_changes_labels_plural"),
      },
      admin: {
        description: t("globals_index_service_usage_changes_description"),
      },
      fields: [
        {
          type: "row",
          fields: [
            {
              name: "requestedAt",
              type: "date",
              label: t("globals_index_service_usage_changes_0_requested_at_label"),
              required: true,
              admin: { description: t("globals_index_service_usage_changes_0_requested_at_description") },
            },
            {
              name: "requestedBy",
              type: "relationship",
              label: t("globals_index_service_usage_changes_0_requested_by_label"),
              relationTo: "users",
              admin: {
                description: t("globals_index_service_usage_changes_0_requested_by_description"),
                placeholder: words(t("globals_index_service_usage_changes_0_requested_by_placeholder")),
              },
            },
            {
              name: "status",
              type: "select",
              label: t("globals_index_service_usage_changes_0_status_label"),
              defaultValue: "Requested",
              options: [
                {
                  value: "Requested",
                  label: t("globals_index_service_usage_changes_0_status_options_requested_label"),
                },
                {
                  value: "Estimated",
                  label: t("globals_index_service_usage_changes_0_status_options_estimated_label"),
                },
                { value: "Approved", label: t("globals_index_service_usage_changes_0_status_options_approved_label") },
                {
                  value: "In progress",
                  label: t("globals_index_service_usage_changes_0_status_options_in_progress_label"),
                },
                { value: "Done", label: t("globals_index_service_usage_changes_0_status_options_done_label") },
              ],
              custom: tones({
                Requested: "neutral",
                Estimated: "info",
                Approved: "warning",
                "In progress": "info",
                Done: "success",
              }),
              admin: {
                description: t("globals_index_service_usage_changes_0_status_description"),
                placeholder: words(t("globals_index_service_usage_changes_0_status_placeholder")),
              },
            },
          ],
        },
        {
          name: "title",
          type: "text",
          label: t("globals_index_service_usage_changes_title_label"),
          localized: true,
          required: true,
          admin: {
            description: t("globals_index_service_usage_changes_title_description"),
            placeholder: t("globals_index_service_usage_changes_title_placeholder"),
          },
        },
      ],
    },
  ],
};

export const globals = [
  ...shellGlobals,
  Assistant,
  Settings,
  FxRates,
  PricingPolicy,
  ApprovalRules,
  AutomationRules,
  MessageTemplates,
  Integrations,
  OnCallRoster,
  ServiceUsage,
];
