import { t } from "../i18n/index.ts";
import type { CollectionConfig, PayloadRequest } from "payload";
import {
  activeRate,
  type FxRate,
  CURRENCIES,
  QUOTE_DECISION_OPTIONS,
  ROLES,
  UNIT_OPTIONS,
  caseRef,
  computed,
  costVisible,
  deskAccess,
  evidence,
  idOf,
  logActivity,
  ruleError,
  scalar,
} from "./shared.ts";
import { words } from "./shared.ts";
import { formats, tones, type CollectionSettings } from "saastemlycrm-design-system/contracts";
import * as link from "../links.ts";
import { IS_MOCK, IS_TEMP_MOCK, NotConnectedError, TempMockError } from "saastemlycrm-design-system/env";
import { quotePreview } from "../pages/quote-preview.ts";
import { APPROVAL_STATUS_AR, CASE_PLACEHOLDER, PO_STATUS_AR, arabic, labelled } from "./fulfilment.ts";

type Json = Record<string, unknown>;
const num = (v: unknown, d = 0) => (typeof v === "number" && Number.isFinite(v) ? v : d);

const QUOTE_STATUS_AR: Record<string, string> = {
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

function minMarginOf(req: PayloadRequest): Promise<number> {
  const ctx = (req.context ??= {}) as { minMargin?: Promise<number> };
  ctx.minMargin ??= req.payload
    .findGlobal({ slug: "pricing-policy" as never, depth: 0 } as never)
    .then((p) => num((p as Json).minMarginPct, 15))
    .catch(() => 15);
  return ctx.minMargin;
}

export const Quotations: CollectionConfig = {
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
    beforeValidate: [
      async ({ data, operation, req }) => {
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
      },
    ],
    beforeChange: [
      ({ data, originalDoc, req }) => {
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
      },
    ],
    afterChange: [
      async ({ doc, previousDoc, req }) => {
        if (!req.context?.seed && previousDoc?.status !== doc.status)
          await logActivity(req, {
            case: idOf(doc.case),
            text: {
              en: `Quotation ${doc.number}: ${previousDoc?.status ?? "—"} → ${doc.status}.`,
              ar: `عرض السعر ${doc.number}: ${QUOTE_STATUS_AR[previousDoc?.status] ?? previousDoc?.status ?? "—"} ← ${QUOTE_STATUS_AR[doc.status] ?? doc.status}.`,
            },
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
      access: { read: costVisible },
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
              async (_q, req) => minMarginOf(req),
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
              async (q, req) => num((q.internal as Json | undefined)?.marginPct) < (await minMarginOf(req)),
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
      async (q, req) => {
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
      },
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
            condition: (_, s) => s?.method === "Customer procurement portal",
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
const amount = (cur: unknown, n: number) =>
  `${scalar(cur)} ${n.toLocaleString("en-US", { maximumFractionDigits: 2 })}`.trim();

const APPROVAL_TYPES_AR: Record<string, string> = {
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
export const FINAL_APPROVAL = ["Approved", "Rejected"];
export const PAYMENT_APPROVALS = ["Supplier deposit (payment)", "Supplier payment"];
const FINANCE_ROLES = ["management", "finance-director", "operations"];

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
const global = (req: PayloadRequest, slug: string) =>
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

const hiddenFromSales = ({ req, doc }: { req: PayloadRequest; doc?: Json }) =>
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

function bankChangeSupplierHref(): string {
  if (IS_TEMP_MOCK) {
    return link.doc("suppliers", "S3");
  } else {
    throw new TempMockError(
      'the bank-detail-change approval\'s "Supplier record" action opens supplier S3 whatever the request: link the approval to its supplier and open that one',
    );
  }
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

const view =
  <K extends keyof ApprovalView>(key: K) =>
  async (a: Json, req: PayloadRequest) =>
    (await approvalView(a, req))[key];

const RECORDED = t("collections_commercial_recorded");
const decide = (decision: "Approve" | "Reject") => ({
  path: "/commercial/approvals/$row.id/decide",
  body: { decision },
});
const PEOPLE = words(t("collections_commercial_people"));

export const Approvals: CollectionConfig = {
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
    read: ({ req }) => Boolean(req.user),
    create: ({ req }) => Boolean(req.user),
    update: ({ req }) => Boolean(req.user),
    delete: ({ req }) => req.user?.role === "management",
  },
  hooks: {
    beforeChange: [
      ({ data, originalDoc, req }) => {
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
      },
    ],
    afterChange: [
      async ({ doc, previousDoc, req }) => {
        if (!req.context?.seed && previousDoc?.status !== doc.status)
          await logActivity(req, {
            case: idOf(doc.case),
            text: {
              en: `Approval “${doc.title}”: ${doc.status}.`,
              ar: `طلب الاعتماد «${doc.title}»: ${APPROVAL_STATUS_AR[doc.status] ?? doc.status}.`,
            },
          });
        return doc;
      },
    ],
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
          access: { read: hiddenFromSales },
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
      access: { read: hiddenFromSales },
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
          defaultValue: ({ user }: { user?: { id?: string } }) => user?.id,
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
      view("canDecide"),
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
      view("progress"),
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
      view("whoDecides"),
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
      view("why"),
    ),
    computed({ name: "afterYou", type: "text", admin: { hidden: true } }, view("afterYou")),
    computed(
      {
        name: "rule",
        type: "text",
        label: t("collections_commercial_approvals_12_label"),
        admin: { hidden: true },
        custom: { toneWhen: [{ when: { twoPerson: { equals: true } }, tone: "warning" }] },
      },
      (a, req) => (a.twoPerson ? (arabic(req) ? "قاعدة الشخصين" : "Two-person rule") : ""),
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
      view("evidence"),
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
      view("quotation"),
    ),
    computed(
      {
        name: "payment",
        type: "group",
        label: t("collections_commercial_approvals_15_label"),
        admin: {
          description: t("collections_commercial_approvals_15_description"),
          condition: (data) => Boolean(data?.payment),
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
      view("payment"),
    ),
  ],
};

export const CustomerPOs: CollectionConfig = {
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
    beforeChange: [
      ({ data }) => {
        const checks = (data.checks as { matches?: boolean; resolution?: string }[] | undefined) ?? [];
        const open = checks.filter((c) => !c.matches && !c.resolution).length;
        if (data.status !== "Cancelled") data.status = open ? "Blocked — mismatch" : "Validated";
        data.openMismatches = open;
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
