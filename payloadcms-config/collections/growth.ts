import { t } from "../i18n/index.ts";
import { field } from "saastemlycrm-design-system/payload";
import * as fields from "../../validators/fields.ts";
import type { CollectionConfig } from "payload";
import { DAY, TODAY, choices, computed, deskAccess, inLanguage, management, related, scalar, words } from "./shared.ts";
import { tones, type CollectionAction, type CollectionSettings } from "saastemlycrm-design-system/contracts";

export const GROWTH_STAGES = [
  "Prospect",
  "Introduced",
  "Registration submitted",
  "Approved vendor",
  "First RFQ",
  "Active account",
  "Closed",
];

const GROWTH_STAGE_OPTIONS = choices(GROWTH_STAGES, {
  Prospect: "عميل محتمل",
  Introduced: "تم التعارف",
  "Registration submitted": "قُدّم التسجيل",
  "Approved vendor": "مورّد معتمد",
  "First RFQ": "أول طلب عرض",
  "Active account": "حساب نشط",
  Closed: "مغلق",
});

export const SALES_CHANNELS = ["Call", "Email", "WhatsApp", "Site visit", "Meeting"];
const SALES_CHANNEL_OPTIONS = choices(SALES_CHANNELS, {
  Call: "مكالمة",
  Email: "البريد الإلكتروني",
  WhatsApp: "WhatsApp",
  "Site visit": "زيارة موقع",
  Meeting: "اجتماع",
});
export const SALES_RESULTS = ["Reached — positive", "Reached — call back", "No answer", "Not interested", "Sent"];
const SALES_RESULT_AR: Record<string, string> = {
  "Reached — positive": "تم الوصول — إيجابي",
  "Reached — call back": "تم الوصول — معاودة الاتصال",
  "No answer": "لا رد",
  "Not interested": "غير مهتم",
  Sent: "مُرسل",
};
const SALES_RESULT_OPTIONS = choices(SALES_RESULTS, SALES_RESULT_AR);

const day = (v: unknown, req?: { locale?: unknown }) =>
  typeof v === "string" && v
    ? new Date(v).toLocaleDateString(req?.locale === "ar" ? "ar-u-nu-latn" : "en-GB", {
        day: "numeric",
        month: "short",
        timeZone: "UTC",
      })
    : "";
const TODAY_START = TODAY.toISOString().slice(0, 10);
const IN_A_WEEK = new Date(TODAY.getTime() + 7 * DAY).toISOString().slice(0, 10);

const outcome = (label: { en: string; ar: string }, planning: boolean): CollectionAction => ({
  label: words(label),
  when: { noNextStep: planning ? { equals: true } : { not_equals: true } },
  call: { path: "/growth/$row.id/outcome", body: { company: "$row.name" } },
  prompt: words({ en: `${label.en} — $row.name`, ar: `${label.ar} — $row.name` }),
  fields: [
    {
      type: "select",
      name: "result",
      label: words(t("collections_growth_outcome_result_label")),
      required: true,
      options: SALES_RESULT_OPTIONS.map((o) => ({ ...o, label: words(o.label) })),
      defaultValue: planning ? "Sent" : "Reached — positive",
      admin: planning
        ? undefined
        : {
            description: words(t("collections_growth_outcome_result_description")),
          },
    },
    {
      type: "textarea",
      name: "note",
      label: words(t("collections_growth_outcome_note_label")),
      admin: {
        placeholder: words(t("collections_growth_outcome_note_placeholder")),
      },
    },
    {
      type: "text",
      name: "nextStep",
      label: words(t("collections_growth_outcome_next_step_label")),
      admin: {
        placeholder: words(t("collections_growth_outcome_next_step_placeholder")),
        description: words(t("collections_growth_outcome_next_step_description")),
      },
    },
    {
      type: "date",
      name: "nextStepDue",
      label: words(t("collections_growth_outcome_next_step_due_label")),
      defaultValue: IN_A_WEEK,
      admin: { width: "50%" },
    },
    {
      type: "select",
      name: "stage",
      label: words(t("collections_growth_outcome_stage_label")),
      options: GROWTH_STAGE_OPTIONS.map((o) => ({ ...o, label: words(o.label) })),
      defaultValue: "$row.stage",
      admin: { width: "50%" },
    },
  ],
  reply: true,
});

export const Opportunities: CollectionConfig = {
  slug: "opportunities",
  labels: {
    singular: t("collections_growth_opportunities_labels_singular"),
    plural: t("collections_growth_opportunities_labels_plural"),
  },
  custom: {
    list: { board: "stage" },
    actions: [
      outcome(t("collections_growth_opportunities_custom_actions_0"), false),
      outcome(t("collections_growth_opportunities_custom_actions_1"), true),
    ],
  } satisfies CollectionSettings,
  admin: {
    useAsTitle: "name",
    defaultColumns: ["name", "stage", "owner", "nextStepDue", "estimatedValue"],
    group: t("collections_growth_opportunities_group"),
  },
  access: deskAccess,
  hooks: {
    beforeChange: [
      ({ data }) => {
        data.noNextStep = !data.nextStep && data.stage !== "Closed" && data.stage !== "Active account";
        return data;
      },
    ],
  },
  fields: [
    {
      type: "row",
      fields: [
        {
          name: "name",
          type: "text",
          label: t("collections_growth_opportunities_0_name_label"),
          required: true,
          admin: {
            description: t("collections_growth_opportunities_0_name_description"),
            placeholder: t("collections_growth_opportunities_0_name_placeholder"),
          },
        },
        {
          name: "kind",
          type: "text",
          label: t("collections_growth_opportunities_0_kind_label"),
          localized: true,
          admin: {
            description: t("collections_growth_opportunities_0_kind_description"),
            placeholder: t("collections_growth_opportunities_0_kind_placeholder"),
          },
        },
      ],
    },
    {
      type: "row",
      fields: [
        {
          name: "segment",
          type: "select",
          label: t("collections_growth_opportunities_1_segment_label"),
          options: [
            { value: "Marine", label: t("collections_growth_opportunities_1_segment_options_marine_label") },
            { value: "Offshore", label: t("collections_growth_opportunities_1_segment_options_offshore_label") },
            { value: "Oil & gas", label: t("collections_growth_opportunities_1_segment_options_oil_gas_label") },
            { value: "Industrial", label: t("collections_growth_opportunities_1_segment_options_industrial_label") },
            {
              value: "Shipbuilding & repair",
              label: t("collections_growth_opportunities_1_segment_options_shipbuilding_repair_label"),
            },
          ],
          admin: {
            description: t("collections_growth_opportunities_1_segment_description"),
            placeholder: words(t("collections_growth_opportunities_1_segment_placeholder")),
          },
        },
        {
          name: "source",
          type: "text",
          label: t("collections_growth_opportunities_1_source_label"),
          admin: {
            description: t("collections_growth_opportunities_1_source_description"),
            placeholder: t("collections_growth_opportunities_1_source_placeholder"),
          },
        },
        {
          name: "estimatedValue",
          type: "text",
          label: t("collections_growth_opportunities_1_estimated_value_label"),
          admin: {
            description: t("collections_growth_opportunities_1_estimated_value_description"),
            placeholder: t("collections_growth_opportunities_1_estimated_value_placeholder"),
          },
        },
      ],
    },
    {
      type: "row",
      fields: [
        {
          name: "nextStep",
          type: "text",
          label: t("collections_growth_opportunities_2_next_step_label"),
          localized: true,
          admin: {
            description: t("collections_growth_opportunities_2_next_step_description"),
            placeholder: t("collections_growth_opportunities_2_next_step_placeholder"),
          },
        },
        {
          name: "nextStepDue",
          type: "date",
          label: t("collections_growth_opportunities_2_next_step_due_label"),
          admin: {
            description: t("collections_growth_opportunities_2_next_step_due_description"),
          },
        },
      ],
    },
    {
      type: "row",
      fields: [
        {
          name: "contact",
          type: "text",
          label: t("collections_growth_opportunities_3_contact_label"),
          admin: {
            description: t("collections_growth_opportunities_3_contact_description"),
            placeholder: t("collections_growth_opportunities_3_contact_placeholder"),
          },
        },
        {
          name: "channel",
          type: "select",
          label: t("collections_growth_opportunities_3_channel_label"),
          options: SALES_CHANNEL_OPTIONS,
          custom: tones(Object.fromEntries(SALES_CHANNELS.map((c) => [c, "info" as const]))),
          admin: {
            description: t("collections_growth_opportunities_3_channel_description"),
            placeholder: words(t("collections_growth_opportunities_3_channel_placeholder")),
          },
        },
      ],
    },
    {
      name: "script",
      type: "textarea",
      localized: true,
      label: t("collections_growth_opportunities_script_label"),
      admin: {
        description: t("collections_growth_opportunities_script_description"),
        placeholder: t("collections_growth_opportunities_script_placeholder"),
      },
    },
    {
      name: "fleetSize",
      type: "number",
      label: t("collections_growth_opportunities_fleet_size_label"),
      min: 0,
      admin: {
        description: t("collections_growth_opportunities_fleet_size_description"),
        placeholder: t("collections_growth_opportunities_fleet_size_placeholder"),
      },
    },
    {
      name: "fleet",
      type: "array",
      label: t("collections_growth_opportunities_fleet_label"),
      labels: {
        singular: t("collections_growth_opportunities_fleet_labels_singular"),
        plural: t("collections_growth_opportunities_fleet_labels_plural"),
      },
      admin: {
        description: t("collections_growth_opportunities_fleet_description"),
      },
      fields: [
        {
          type: "row",
          fields: [
            {
              name: "name",
              type: "text",
              label: t("collections_growth_opportunities_fleet_name_label"),
              required: true,
              admin: {
                description: t("collections_growth_opportunities_fleet_name_description"),
                placeholder: t("collections_growth_opportunities_fleet_name_placeholder"),
              },
            },
            {
              name: "imo",
              type: "text",
              label: t("collections_growth_opportunities_fleet_imo_label"),
              admin: {
                description: t("collections_growth_opportunities_fleet_imo_description"),
                placeholder: t("collections_growth_opportunities_fleet_imo_placeholder"),
              },
              validate: field(fields.imo),
            },
            {
              name: "vesselType",
              type: "text",
              label: t("collections_growth_opportunities_fleet_vessel_type_label"),
              admin: {
                description: t("collections_growth_opportunities_fleet_vessel_type_description"),
                placeholder: t("collections_growth_opportunities_fleet_vessel_type_placeholder"),
              },
            },
          ],
        },
      ],
    },
    {
      name: "outcomes",
      type: "array",
      label: t("collections_growth_opportunities_outcomes_label"),
      labels: {
        singular: t("collections_growth_opportunities_outcomes_labels_singular"),
        plural: t("collections_growth_opportunities_outcomes_labels_plural"),
      },
      admin: {
        description: t("collections_growth_opportunities_outcomes_description"),
      },
      fields: [
        {
          type: "row",
          fields: [
            {
              name: "at",
              type: "date",
              label: t("collections_growth_opportunities_outcomes_0_at_label"),
              admin: { description: t("collections_growth_opportunities_outcomes_0_at_description") },
            },
            {
              name: "result",
              type: "select",
              label: t("collections_growth_opportunities_outcomes_0_result_label"),
              options: SALES_RESULT_OPTIONS,
              admin: {
                description: t("collections_growth_opportunities_outcomes_0_result_description"),
                placeholder: words(t("collections_growth_opportunities_outcomes_0_result_placeholder")),
              },
            },
            {
              name: "by",
              type: "relationship",
              label: t("collections_growth_opportunities_outcomes_0_by_label"),
              relationTo: "users",
              admin: {
                description: t("collections_growth_opportunities_outcomes_0_by_description"),
                placeholder: words(t("collections_growth_opportunities_outcomes_0_by_placeholder")),
              },
            },
          ],
        },
        {
          name: "note",
          type: "textarea",
          label: t("collections_growth_opportunities_outcomes_note_label"),
          localized: true,
          admin: {
            description: t("collections_growth_opportunities_outcomes_note_description"),
            placeholder: t("collections_growth_opportunities_outcomes_note_placeholder"),
          },
        },
      ],
    },
    {
      name: "customer",
      type: "relationship",
      label: t("collections_growth_opportunities_customer_label"),
      relationTo: "customers",
      admin: {
        description: t("collections_growth_opportunities_customer_description"),
        placeholder: words(t("collections_growth_opportunities_customer_placeholder")),
      },
    },
    {
      name: "notes",
      type: "textarea",
      label: t("collections_growth_opportunities_notes_label"),
      localized: true,
      admin: {
        description: t("collections_growth_opportunities_notes_description"),
        placeholder: t("collections_growth_opportunities_notes_placeholder"),
      },
    },
    {
      name: "stage",
      type: "select",
      label: t("collections_growth_opportunities_stage_label"),
      required: true,
      defaultValue: "Prospect",
      options: GROWTH_STAGE_OPTIONS,
      admin: {
        position: "sidebar",
        description: t("collections_growth_opportunities_stage_description"),
        placeholder: words(t("collections_growth_opportunities_stage_placeholder")),
      },
    },
    {
      name: "owner",
      type: "relationship",
      label: t("collections_growth_opportunities_owner_label"),
      relationTo: "users",
      required: true,
      admin: {
        position: "sidebar",
        description: t("collections_growth_opportunities_owner_description"),
        placeholder: words(t("collections_growth_opportunities_owner_placeholder")),
      },
    },
    {
      name: "noNextStep",
      type: "checkbox",
      label: t("collections_growth_opportunities_no_next_step_label"),
      admin: {
        position: "sidebar",
        readOnly: true,
        description: t("collections_growth_opportunities_no_next_step_description"),
      },
    },
    computed(
      {
        name: "step",
        type: "text",
        label: t("collections_growth_opportunities_13_label"),
        custom: {
          toneWhen: [
            { when: { noNextStep: { equals: true } }, tone: "error" },
            { when: { nextStepDue: { less_than: TODAY_START } }, tone: "error" },
          ],
        },
        admin: {
          position: "sidebar",
          description: t("collections_growth_opportunities_13_description"),
        },
      },
      (o, req) => {
        if (o.noNextStep === true) return inLanguage(req, t("collections_growth_opportunities_13"));
        if (typeof o.nextStepDue !== "string" || !o.nextStepDue)
          return o.nextStep ? inLanguage(req, t("collections_growth_opportunities_13_2")) : null;
        const due = day(o.nextStepDue, req);
        return o.nextStepDue < TODAY_START ? inLanguage(req, t("collections_growth_opportunities", { due })) : due;
      },
    ),
    computed(
      {
        name: "brief",
        type: "text",
        label: t("collections_growth_opportunities_14_label"),
        admin: {
          condition: () => false,
          description: t("collections_growth_opportunities_14_description"),
        },
      },
      (o, req) => scalar(o.nextStep) || inLanguage(req, t("collections_growth_opportunities_14")),
    ),
    computed(
      {
        name: "lastOutcome",
        type: "text",
        label: t("collections_growth_opportunities_15_label"),
        admin: {
          condition: () => false,
          description: t("collections_growth_opportunities_15_description"),
        },
      },
      async (o, req) => {
        const last = (o.outcomes as { at?: string; result?: string; note?: string; by?: unknown }[] | undefined)?.at(
          -1,
        );
        if (!last) return null;
        const by = scalar((await related(req, "users", last.by))?.name);
        const result = scalar(last.result);
        const note = last.note ? ` — ${last.note}` : "";
        const when = [by, day(last.at, req)].filter(Boolean);
        return inLanguage(req, {
          en: `Last: ${result}${note} (${when.join(", ")})`,
          ar: `آخر نتيجة: ${SALES_RESULT_AR[result] ?? result}${note} (${when.join("، ")})`,
        });
      },
    ),
  ],
};

export const VendorRegistrations: CollectionConfig = {
  slug: "vendor-registrations",
  labels: {
    singular: t("collections_growth_vendor_registrations_labels_singular"),
    plural: t("collections_growth_vendor_registrations_labels_plural"),
  },
  admin: {
    useAsTitle: "company",
    defaultColumns: ["company", "portal", "status", "submittedAt", "renewBy"],
    group: t("collections_growth_vendor_registrations_group"),
  },
  access: deskAccess,
  fields: [
    {
      type: "row",
      fields: [
        {
          name: "company",
          type: "text",
          label: t("collections_growth_vendor_registrations_0_company_label"),
          required: true,
          admin: {
            description: t("collections_growth_vendor_registrations_0_company_description"),
            placeholder: t("collections_growth_vendor_registrations_0_company_placeholder"),
          },
        },
        {
          name: "customer",
          type: "relationship",
          label: t("collections_growth_vendor_registrations_0_customer_label"),
          relationTo: "customers",
          admin: {
            description: t("collections_growth_vendor_registrations_0_customer_description"),
            placeholder: words(t("collections_growth_vendor_registrations_0_customer_placeholder")),
          },
        },
        {
          name: "opportunity",
          type: "relationship",
          label: t("collections_growth_vendor_registrations_0_opportunity_label"),
          relationTo: "opportunities",
          admin: {
            description: t("collections_growth_vendor_registrations_0_opportunity_description"),
            placeholder: words(t("collections_growth_vendor_registrations_0_opportunity_placeholder")),
          },
        },
      ],
    },
    {
      name: "portal",
      type: "text",
      label: t("collections_growth_vendor_registrations_portal_label"),
      admin: {
        description: t("collections_growth_vendor_registrations_portal_description"),
        placeholder: t("collections_growth_vendor_registrations_portal_placeholder"),
      },
    },
    {
      type: "row",
      fields: [
        {
          name: "submittedAt",
          type: "date",
          label: t("collections_growth_vendor_registrations_2_submitted_at_label"),
          admin: { description: t("collections_growth_vendor_registrations_2_submitted_at_description") },
        },
        {
          name: "committeeDate",
          type: "date",
          label: t("collections_growth_vendor_registrations_2_committee_date_label"),
          admin: {
            description: t("collections_growth_vendor_registrations_2_committee_date_description"),
          },
        },
        {
          name: "renewBy",
          type: "date",
          label: t("collections_growth_vendor_registrations_2_renew_by_label"),
          admin: { description: t("collections_growth_vendor_registrations_2_renew_by_description") },
        },
      ],
    },
    {
      name: "contact",
      type: "text",
      label: t("collections_growth_vendor_registrations_contact_label"),
      admin: {
        description: t("collections_growth_vendor_registrations_contact_description"),
        placeholder: t("collections_growth_vendor_registrations_contact_placeholder"),
      },
    },
    {
      name: "documents",
      type: "array",
      label: t("collections_growth_vendor_registrations_documents_label"),
      admin: {
        description: t("collections_growth_vendor_registrations_documents_description"),
      },
      fields: [
        {
          type: "row",
          fields: [
            {
              name: "name",
              type: "text",
              label: t("collections_growth_vendor_registrations_documents_name_label"),
              localized: true,
              required: true,
              admin: {
                description: t("collections_growth_vendor_registrations_documents_name_description"),
                placeholder: t("collections_growth_vendor_registrations_documents_name_placeholder"),
              },
            },
            {
              name: "status",
              type: "select",
              label: t("collections_growth_vendor_registrations_documents_status_label"),
              options: [
                {
                  value: "Missing",
                  label: t("collections_growth_vendor_registrations_documents_status_options_missing_label"),
                },
                {
                  value: "Ready",
                  label: t("collections_growth_vendor_registrations_documents_status_options_ready_label"),
                },
                {
                  value: "Submitted",
                  label: t("collections_growth_vendor_registrations_documents_status_options_submitted_label"),
                },
                {
                  value: "Expired",
                  label: t("collections_growth_vendor_registrations_documents_status_options_expired_label"),
                },
              ],
              defaultValue: "Missing",
              admin: {
                description: t("collections_growth_vendor_registrations_documents_status_description"),
                placeholder: words(t("collections_growth_vendor_registrations_documents_status_placeholder")),
              },
            },
            {
              name: "file",
              type: "upload",
              label: t("collections_growth_vendor_registrations_documents_file_label"),
              relationTo: "media",
              admin: {
                description: t("collections_growth_vendor_registrations_documents_file_description"),
              },
            },
          ],
        },
      ],
    },
    {
      name: "nextStep",
      type: "text",
      label: t("collections_growth_vendor_registrations_next_step_label"),
      localized: true,
      admin: {
        description: t("collections_growth_vendor_registrations_next_step_description"),
        placeholder: t("collections_growth_vendor_registrations_next_step_placeholder"),
      },
    },
    {
      name: "status",
      type: "select",
      label: t("collections_growth_vendor_registrations_status_label"),
      required: true,
      defaultValue: "Documents requested",
      options: [
        {
          value: "Documents requested",
          label: t("collections_growth_vendor_registrations_status_options_documents_requested_label"),
        },
        { value: "Submitted", label: t("collections_growth_vendor_registrations_status_options_submitted_label") },
        {
          value: "Under review",
          label: t("collections_growth_vendor_registrations_status_options_under_review_label"),
        },
        { value: "Approved", label: t("collections_growth_vendor_registrations_status_options_approved_label") },
        { value: "Rejected", label: t("collections_growth_vendor_registrations_status_options_rejected_label") },
        {
          value: "Renewal overdue",
          label: t("collections_growth_vendor_registrations_status_options_renewal_overdue_label"),
        },
      ],
      custom: tones({
        "Documents requested": "warning",
        Submitted: "info",
        "Under review": "info",
        Approved: "success",
        Rejected: "error",
        "Renewal overdue": "error",
      }),
      admin: {
        position: "sidebar",
        description: t("collections_growth_vendor_registrations_status_description"),
        placeholder: words(t("collections_growth_vendor_registrations_status_placeholder")),
      },
    },
    computed(
      {
        name: "dates",
        type: "text",
        label: t("collections_growth_vendor_registrations_7_label"),
        admin: {
          condition: () => false,
          description: t("collections_growth_vendor_registrations_7_description"),
        },
      },
      (r, req) =>
        [
          r.submittedAt &&
            inLanguage(req, { en: `Submitted ${day(r.submittedAt)}`, ar: `قُدّم ${day(r.submittedAt, req)}` }),
          r.committeeDate &&
            inLanguage(req, { en: `Committee ${day(r.committeeDate)}`, ar: `اللجنة ${day(r.committeeDate, req)}` }),
          r.renewBy && inLanguage(req, { en: `Renew by ${day(r.renewBy)}`, ar: `التجديد قبل ${day(r.renewBy, req)}` }),
        ]
          .filter(Boolean)
          .join(" · ") || null,
    ),
    computed(
      {
        name: "paperwork",
        type: "text",
        label: t("collections_growth_vendor_registrations_8_label"),
        admin: {
          condition: () => false,
          description: t("collections_growth_vendor_registrations_8_description"),
        },
      },
      (r, req) =>
        ((r.documents as { name?: string; status?: string }[] | undefined) ?? [])
          .map((d) => {
            const status = scalar(d.status) || "Missing";
            const flag = inLanguage(req, { en: status.toLowerCase(), ar: status === "Missing" ? "ناقص" : "منتهي" });
            return status === "Missing" || status === "Expired" ? `${scalar(d.name)} — ${flag}` : scalar(d.name);
          })
          .join(" · ") || null,
    ),
  ],
};

export const Campaigns: CollectionConfig = {
  slug: "campaigns",
  labels: {
    singular: t("collections_growth_campaigns_labels_singular"),
    plural: t("collections_growth_campaigns_labels_plural"),
  },
  admin: {
    useAsTitle: "name",
    defaultColumns: ["name", "audience", "contentStatus", "status", "scheduledAt"],
    group: t("collections_growth_campaigns_group"),
  },
  access: {
    read: ({ req }) => Boolean(req.user),
    create: ({ req }) => Boolean(req.user),
    update: ({ req }) => Boolean(req.user),
    delete: management,
  },
  hooks: {
    beforeChange: [
      ({ data, originalDoc, req }) => {
        const sending = ["Scheduled", "Sent"].includes(String(data.status)) && data.status !== originalDoc?.status;
        if (sending && req.user?.role !== "management" && !req.context?.seed)
          throw Object.assign(new Error("Only management can schedule or send campaigns."), {
            status: 403,
            name: "Forbidden",
          });
        if (sending && data.contentStatus !== "Approved")
          throw Object.assign(new Error("Content must be approved before sending."), { status: 400, name: "APIError" });
        return data;
      },
    ],
  },
  fields: [
    {
      name: "name",
      type: "text",
      label: t("collections_growth_campaigns_name_label"),
      localized: true,
      required: true,
      admin: {
        description: t("collections_growth_campaigns_name_description"),
        placeholder: t("collections_growth_campaigns_name_placeholder"),
      },
    },
    {
      type: "row",
      fields: [
        {
          name: "audience",
          type: "text",
          label: t("collections_growth_campaigns_1_audience_label"),
          localized: true,
          required: true,
          admin: {
            description: t("collections_growth_campaigns_1_audience_description"),
            placeholder: t("collections_growth_campaigns_1_audience_placeholder"),
          },
        },
        {
          name: "recipients",
          type: "number",
          label: t("collections_growth_campaigns_1_recipients_label"),
          min: 0,
          admin: {
            description: t("collections_growth_campaigns_1_recipients_description"),
            placeholder: t("collections_growth_campaigns_1_recipients_placeholder"),
          },
        },
        {
          name: "consentOnly",
          type: "checkbox",
          defaultValue: true,
          label: t("collections_growth_campaigns_1_consent_only_label"),
          admin: {
            description: t("collections_growth_campaigns_1_consent_only_description"),
          },
        },
      ],
    },
    {
      name: "subject",
      type: "text",
      label: t("collections_growth_campaigns_subject_label"),
      localized: true,
      admin: {
        description: t("collections_growth_campaigns_subject_description"),
        placeholder: t("collections_growth_campaigns_subject_placeholder"),
      },
    },
    {
      name: "body",
      type: "textarea",
      label: t("collections_growth_campaigns_body_label"),
      localized: true,
      admin: {
        description: t("collections_growth_campaigns_body_description"),
        placeholder: t("collections_growth_campaigns_body_placeholder"),
      },
    },
    {
      type: "row",
      fields: [
        {
          name: "contentStatus",
          type: "select",
          label: t("collections_growth_campaigns_4_content_status_label"),
          defaultValue: "Draft",
          options: [
            { value: "Draft", label: t("collections_growth_campaigns_4_content_status_options_draft_label") },
            {
              value: "Awaiting approval",
              label: t("collections_growth_campaigns_4_content_status_options_awaiting_approval_label"),
            },
            { value: "Approved", label: t("collections_growth_campaigns_4_content_status_options_approved_label") },
          ],
          custom: tones({ Draft: "warning", "Awaiting approval": "warning", Approved: "success" }),
          admin: {
            description: t("collections_growth_campaigns_4_content_status_description"),
            placeholder: words(t("collections_growth_campaigns_4_content_status_placeholder")),
          },
        },
        {
          name: "scheduledAt",
          type: "date",
          label: t("collections_growth_campaigns_4_scheduled_at_label"),
          admin: { description: t("collections_growth_campaigns_4_scheduled_at_description") },
        },
      ],
    },
    {
      name: "stats",
      type: "group",
      label: t("collections_growth_campaigns_stats_label"),
      admin: { description: t("collections_growth_campaigns_stats_description") },
      fields: [
        {
          type: "row",
          fields: [
            {
              name: "sent",
              type: "number",
              label: t("collections_growth_campaigns_stats_sent_label"),
              min: 0,
              admin: {
                description: t("collections_growth_campaigns_stats_sent_description"),
                placeholder: t("collections_growth_campaigns_stats_sent_placeholder"),
              },
            },
            {
              name: "opened",
              type: "number",
              label: t("collections_growth_campaigns_stats_opened_label"),
              min: 0,
              admin: {
                description: t("collections_growth_campaigns_stats_opened_description"),
                placeholder: t("collections_growth_campaigns_stats_opened_placeholder"),
              },
            },
            {
              name: "replied",
              type: "number",
              label: t("collections_growth_campaigns_stats_replied_label"),
              min: 0,
              admin: {
                description: t("collections_growth_campaigns_stats_replied_description"),
                placeholder: t("collections_growth_campaigns_stats_replied_placeholder"),
              },
            },
          ],
        },
      ],
    },
    {
      name: "status",
      type: "select",
      label: t("collections_growth_campaigns_status_label"),
      defaultValue: "Draft",
      options: [
        { value: "Draft", label: t("collections_growth_campaigns_status_options_draft_label") },
        { value: "Scheduled", label: t("collections_growth_campaigns_status_options_scheduled_label") },
        { value: "Sent", label: t("collections_growth_campaigns_status_options_sent_label") },
        { value: "Cancelled", label: t("collections_growth_campaigns_status_options_cancelled_label") },
      ],
      admin: {
        position: "sidebar",
        description: t("collections_growth_campaigns_status_description"),
        placeholder: words(t("collections_growth_campaigns_status_placeholder")),
      },
    },
    computed(
      {
        name: "reach",
        type: "text",
        label: t("collections_growth_campaigns_7_label"),
        admin: {
          condition: () => false,
          description: t("collections_growth_campaigns_7_description"),
        },
      },
      (c, req) => {
        const n = Number(c.recipients) || 0;
        return [
          scalar(c.audience),
          inLanguage(req, t("collections_growth_campaigns", { n })),
          c.consentOnly !== false ? inLanguage(req, t("collections_growth_campaigns_7_2")) : "",
        ]
          .filter(Boolean)
          .join(" · ");
      },
    ),
    computed(
      {
        name: "results",
        type: "text",
        label: t("collections_growth_campaigns_8_label"),
        admin: {
          condition: () => false,
          description: t("collections_growth_campaigns_8_description"),
        },
      },
      (c, req) => {
        const s = (c.stats as { sent?: number; opened?: number; replied?: number } | undefined) ?? {};
        const [sent, opened, replied] = [Number(s.sent), Number(s.opened) || 0, Number(s.replied) || 0];
        return sent ? inLanguage(req, t("collections_growth_campaigns_2", { sent, opened, replied })) : null;
      },
    ),
  ],
};
