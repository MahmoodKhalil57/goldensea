import { t } from "../../lib/i18n.ts";
import type { CollectionConfig } from "payload";
import { DAY, TODAY, words, choices, computed } from "../../lib/collections.ts";
import { type CollectionAction, tones, type CollectionSettings } from "saastemlycrm-design-system/contracts";
import type { Config } from "../../lib/config.ts";
import { deskAccess } from "./shared.ts";

export const outcome = (label: { en: string; ar: string }, planning: boolean): CollectionAction => ({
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

export const IN_A_WEEK = new Date(TODAY.getTime() + 7 * DAY).toISOString().slice(0, 10);

export const GROWTH_STAGES = [
  "Prospect",
  "Introduced",
  "Registration submitted",
  "Approved vendor",
  "First RFQ",
  "Active account",
  "Closed",
];

export const GROWTH_STAGE_OPTIONS = choices(GROWTH_STAGES, {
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
export const SALES_RESULT_AR: Record<string, string> = {
  "Reached — positive": "تم الوصول — إيجابي",
  "Reached — call back": "تم الوصول — معاودة الاتصال",
  "No answer": "لا رد",
  "Not interested": "غير مهتم",
  Sent: "مُرسل",
};
export const SALES_RESULT_OPTIONS = choices(SALES_RESULTS, SALES_RESULT_AR);

export const TODAY_START = TODAY.toISOString().slice(0, 10);

export const Opportunities: Config<CollectionConfig> = {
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
    beforeChange: ["#backend.collections.growth.opportunitiesBeforeChange"],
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
              validate: "#backend.collections.growth.opportunitiesFleetImoValidate",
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
      "#backend.collections.growth.opportunitiesStep",
    ),
    computed(
      {
        name: "brief",
        type: "text",
        label: t("collections_growth_opportunities_14_label"),
        admin: {
          condition: "#frontend.collections.growth.opportunitiesCondition",
          description: t("collections_growth_opportunities_14_description"),
        },
      },
      "#backend.collections.growth.opportunitiesBrief",
    ),
    computed(
      {
        name: "lastOutcome",
        type: "text",
        label: t("collections_growth_opportunities_15_label"),
        admin: {
          condition: "#frontend.collections.growth.opportunities15Condition",
          description: t("collections_growth_opportunities_15_description"),
        },
      },
      "#backend.collections.growth.opportunitiesLastOutcome",
    ),
  ],
};

export const VendorRegistrations: Config<CollectionConfig> = {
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
          condition: "#frontend.collections.growth.vendorRegistrationsCondition",
          description: t("collections_growth_vendor_registrations_7_description"),
        },
      },
      "#backend.collections.growth.vendorRegistrationsDates",
    ),
    computed(
      {
        name: "paperwork",
        type: "text",
        label: t("collections_growth_vendor_registrations_8_label"),
        admin: {
          condition: "#frontend.collections.growth.vendorRegistrations8Condition",
          description: t("collections_growth_vendor_registrations_8_description"),
        },
      },
      "#backend.collections.growth.vendorRegistrationsPaperwork",
    ),
  ],
};

export const Campaigns: Config<CollectionConfig> = {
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
    read: "#backend.collections.growth.campaignsAccessRead",
    create: "#backend.collections.growth.campaignsAccessCreate",
    update: "#backend.collections.growth.campaignsAccessUpdate",
    delete: "#lib.collections.management",
  },
  hooks: {
    beforeChange: ["#backend.collections.growth.campaignsBeforeChange"],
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
          condition: "#frontend.collections.growth.campaignsCondition",
          description: t("collections_growth_campaigns_7_description"),
        },
      },
      "#backend.collections.growth.campaignsReach",
    ),
    computed(
      {
        name: "results",
        type: "text",
        label: t("collections_growth_campaigns_8_label"),
        admin: {
          condition: "#frontend.collections.growth.campaigns8Condition",
          description: t("collections_growth_campaigns_8_description"),
        },
      },
      "#backend.collections.growth.campaignsResults",
    ),
  ],
};
