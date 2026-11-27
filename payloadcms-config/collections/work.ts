import { t } from "../i18n/index.ts";
import type { CollectionConfig } from "payload";
import {
  DAY,
  TODAY,
  choices,
  computed,
  deskAccess,
  idOf,
  inLanguage,
  loggedIn,
  management,
  related,
  ruleError,
  scalar,
  type Words,
  asText,
  words,
} from "./shared.ts";
import { tones, type CollectionAction, type CollectionSettings } from "saastemlycrm-design-system/contracts";

const clock = (d: Date) => d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "UTC" });
export function dueLabel(iso: unknown, req?: { locale?: unknown }): string | null {
  if (typeof iso !== "string" || !iso) return null;
  const d = new Date(iso);
  if (d < TODAY) return inLanguage(req, t("collections_work"));
  const timed = d.getTime() % DAY !== 0;
  if (Math.floor(d.getTime() / DAY) === Math.floor(TODAY.getTime() / DAY))
    return timed ? clock(d) : inLanguage(req, t("collections_work_2"));
  const day = d.toLocaleDateString(req?.locale === "ar" ? "ar-u-nu-latn" : "en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
  return timed ? `${day} ${clock(d)}` : day;
}

const KIND_LABEL: Record<string, { en: string; ar: string }> = {
  auto: t("collections_work_kind_label_auto"),
  human: t("collections_work_kind_label_human"),
  alert: t("collections_work_kind_label_alert"),
};

export const Activities: CollectionConfig = {
  slug: "activities",
  labels: {
    singular: t("collections_work_activities_labels_singular"),
    plural: t("collections_work_activities_labels_plural"),
  },
  admin: {
    useAsTitle: "text",
    defaultColumns: ["at", "case", "kind", "text", "actor"],
    group: t("collections_work_activities_group"),
  },
  defaultSort: "-at",
  access: { read: loggedIn, create: loggedIn, update: () => false, delete: management },
  fields: [
    {
      type: "row",
      fields: [
        {
          name: "at",
          type: "date",
          label: t("collections_work_activities_0_at_label"),
          required: true,
          defaultValue: () => new Date().toISOString(),
          admin: {
            date: { pickerAppearance: "dayAndTime" },
            description: t("collections_work_activities_0_at_description"),
          },
        },
        {
          name: "case",
          type: "relationship",
          label: t("collections_work_activities_0_case_label"),
          relationTo: "cases",
          index: true,
          admin: {
            description: t("collections_work_activities_0_case_description"),
            placeholder: words(t("collections_work_activities_0_case_placeholder")),
          },
        },
        {
          name: "kind",
          type: "select",
          label: t("collections_work_activities_0_kind_label"),
          options: [
            { label: t("collections_work_activities_0_kind_options_auto_label"), value: "auto" },
            { label: t("collections_work_activities_0_kind_options_human_label"), value: "human" },
            { label: t("collections_work_activities_0_kind_options_alert_label"), value: "alert" },
          ],
          custom: tones({ auto: "info", human: "success", alert: "warning" }),
          defaultValue: "auto",
          admin: {
            description: t("collections_work_activities_0_kind_description"),
            placeholder: words(t("collections_work_activities_0_kind_placeholder")),
          },
        },
      ],
    },
    {
      name: "text",
      type: "textarea",
      label: t("collections_work_activities_text_label"),
      localized: true,
      required: true,
      admin: {
        description: t("collections_work_activities_text_description"),
        placeholder: t("collections_work_activities_text_placeholder"),
      },
    },
    {
      type: "row",
      fields: [
        {
          name: "actor",
          type: "relationship",
          label: t("collections_work_activities_2_actor_label"),
          relationTo: "users",
          admin: {
            description: t("collections_work_activities_2_actor_description"),
            placeholder: words(t("collections_work_activities_2_actor_placeholder")),
          },
        },
        {
          name: "entity",
          type: "text",
          label: t("collections_work_activities_2_entity_label"),
          admin: {
            description: t("collections_work_activities_2_entity_description"),
            placeholder: t("collections_work_activities_2_entity_placeholder"),
          },
        },
        {
          name: "rule",
          type: "text",
          label: t("collections_work_activities_2_rule_label"),
          admin: {
            description: t("collections_work_activities_2_rule_description"),
            placeholder: t("collections_work_activities_2_rule_placeholder"),
          },
        },
      ],
    },
    {
      name: "undoOf",
      type: "relationship",
      relationTo: "activities",
      label: t("collections_work_activities_undo_of_label"),
      admin: {
        description: t("collections_work_activities_undo_of_description"),
        placeholder: words(t("collections_work_activities_undo_of_placeholder")),
      },
    },
    computed(
      {
        name: "byline",
        type: "text",
        label: t("collections_work_activities_4_label"),
        admin: {
          condition: () => false,
          description: t("collections_work_activities_4_description"),
        },
      },
      async (a, req) => {
        const kind = inLanguage(req, KIND_LABEL[scalar(a.kind)] ?? KIND_LABEL.auto!);
        const actor = a.actor ? scalar((await related(req, "users", a.actor))?.name) : "";
        const system = inLanguage(req, t("collections_work_activities_4_system"));
        const rule = a.rule ? inLanguage(req, t("collections_work_activities_rule", { rule: scalar(a.rule) })) : "";
        return [kind, actor || (a.kind === "human" ? "" : system), rule].filter(Boolean).join(" · ");
      },
    ),
  ],
};

export const Tasks: CollectionConfig = {
  slug: "tasks",
  labels: { singular: t("collections_work_tasks_labels_singular"), plural: t("collections_work_tasks_labels_plural") },
  custom: { list: { board: "status", cardFields: ["type", "due", "owner"] } } satisfies CollectionSettings,
  admin: {
    useAsTitle: "title",
    defaultColumns: ["title", "type", "channel", "due", "owner", "status"],
    group: t("collections_work_tasks_group"),
  },
  defaultSort: "due",
  access: deskAccess,
  hooks: {
    beforeChange: [
      async ({ data, req }) => {
        if (data.type !== "Customer follow-up" || !data.customer || data.internalOnly) return data;
        const c = (await req.payload
          .findByID({ collection: "customers", id: String(idOf(data.customer)), depth: 0 })
          .catch(() => null)) as { contactRule?: string } | null;
        if (c?.contactRule === "do-not-chase")
          throw ruleError("This customer must not be chased — create an internal reminder instead.");
        return data;
      },
    ],
  },
  fields: [
    {
      name: "title",
      type: "text",
      label: t("collections_work_tasks_title_label"),
      localized: true,
      required: true,
      admin: {
        description: t("collections_work_tasks_title_description"),
        placeholder: t("collections_work_tasks_title_placeholder"),
      },
    },
    {
      type: "row",
      fields: [
        {
          name: "type",
          type: "select",
          label: t("collections_work_tasks_1_type_label"),
          required: true,
          options: [
            { value: "Supplier reminder", label: t("collections_work_tasks_1_type_options_supplier_reminder_label") },
            { value: "Customer follow-up", label: t("collections_work_tasks_1_type_options_customer_follow_up_label") },
            { value: "Internal reminder", label: t("collections_work_tasks_1_type_options_internal_reminder_label") },
            { value: "Sales next step", label: t("collections_work_tasks_1_type_options_sales_next_step_label") },
            { value: "Collection", label: t("collections_work_tasks_1_type_options_collection_label") },
            { value: "Delivery task", label: t("collections_work_tasks_1_type_options_delivery_task_label") },
            { value: "Clarification", label: t("collections_work_tasks_1_type_options_clarification_label") },
          ],
          admin: {
            description: t("collections_work_tasks_1_type_description"),
            placeholder: words(t("collections_work_tasks_1_type_placeholder")),
          },
        },
        {
          name: "channel",
          type: "select",
          label: t("collections_work_tasks_1_channel_label"),
          options: [
            { value: "Email", label: t("collections_work_tasks_1_channel_options_email_label") },
            { value: "Call", label: t("collections_work_tasks_1_channel_options_call_label") },
            { value: "WhatsApp", label: t("collections_work_tasks_1_channel_options_whats_app_label") },
            { value: "Site visit", label: t("collections_work_tasks_1_channel_options_site_visit_label") },
            { value: "Meeting", label: t("collections_work_tasks_1_channel_options_meeting_label") },
            { value: "Internal", label: t("collections_work_tasks_1_channel_options_internal_label") },
          ],
          admin: {
            description: t("collections_work_tasks_1_channel_description"),
            placeholder: words(t("collections_work_tasks_1_channel_placeholder")),
          },
        },
        {
          name: "due",
          type: "date",
          label: t("collections_work_tasks_1_due_label"),
          required: true,
          admin: {
            date: { pickerAppearance: "dayAndTime" },
            description: t("collections_work_tasks_1_due_description"),
          },
        },
      ],
    },
    computed(
      {
        name: "when",
        type: "text",
        label: t("collections_work_tasks_2_label"),
        custom: { toneWhen: [{ when: { when: { in: ["Overdue", "متأخرة"] } }, tone: "error" }] },
        admin: {
          position: "sidebar",
          description: t("collections_work_tasks_2_description"),
        },
      },
      (t, req) => (t.status === "Open" || !t.status ? dueLabel(t.due, req) : null),
    ),
    {
      type: "row",
      fields: [
        {
          name: "case",
          type: "relationship",
          label: t("collections_work_tasks_3_case_label"),
          relationTo: "cases",
          admin: {
            description: t("collections_work_tasks_3_case_description"),
            placeholder: words(t("collections_work_tasks_3_case_placeholder")),
          },
        },
        {
          name: "customer",
          type: "relationship",
          label: t("collections_work_tasks_3_customer_label"),
          relationTo: "customers",
          admin: {
            description: t("collections_work_tasks_3_customer_description"),
            placeholder: words(t("collections_work_tasks_3_customer_placeholder")),
          },
        },
        {
          name: "supplier",
          type: "relationship",
          label: t("collections_work_tasks_3_supplier_label"),
          relationTo: "suppliers",
          admin: {
            description: t("collections_work_tasks_3_supplier_description"),
            placeholder: words(t("collections_work_tasks_3_supplier_placeholder")),
          },
        },
        {
          name: "opportunity",
          type: "relationship",
          label: t("collections_work_tasks_3_opportunity_label"),
          relationTo: "opportunities",
          admin: {
            description: t("collections_work_tasks_3_opportunity_description"),
            placeholder: words(t("collections_work_tasks_3_opportunity_placeholder")),
          },
        },
      ],
    },
    {
      name: "who",
      type: "text",
      label: t("collections_work_tasks_who_label"),
      admin: {
        description: t("collections_work_tasks_who_description"),
        placeholder: t("collections_work_tasks_who_placeholder"),
      },
    },
    {
      name: "goal",
      type: "text",
      label: t("collections_work_tasks_goal_label"),
      localized: true,
      admin: {
        description: t("collections_work_tasks_goal_description"),
        placeholder: t("collections_work_tasks_goal_placeholder"),
      },
    },
    {
      name: "script",
      type: "textarea",
      localized: true,
      label: t("collections_work_tasks_script_label"),
      admin: {
        description: t("collections_work_tasks_script_description"),
        placeholder: t("collections_work_tasks_script_placeholder"),
      },
    },
    {
      name: "internalOnly",
      type: "checkbox",
      label: t("collections_work_tasks_internal_only_label"),
      defaultValue: false,
      admin: {
        description: t("collections_work_tasks_internal_only_description"),
      },
      custom: {
        about: t("collections_work_tasks_internal_only_custom_about"),
      },
    },
    {
      name: "outcome",
      type: "group",
      label: t("collections_work_tasks_outcome_label"),
      admin: {
        description: t("collections_work_tasks_outcome_description"),
        condition: (data) => data?.status === "Done" || data?.status === "Skipped",
      },
      fields: [
        {
          type: "row",
          fields: [
            {
              name: "result",
              type: "select",
              label: t("collections_work_tasks_outcome_0_result_label"),
              options: [
                {
                  value: "Reached — positive",
                  label: t("collections_work_tasks_outcome_0_result_options_reached_positive_label"),
                },
                {
                  value: "Reached — call back",
                  label: t("collections_work_tasks_outcome_0_result_options_reached_call_back_label"),
                },
                { value: "No answer", label: t("collections_work_tasks_outcome_0_result_options_no_answer_label") },
                {
                  value: "Not interested",
                  label: t("collections_work_tasks_outcome_0_result_options_not_interested_label"),
                },
                { value: "Sent", label: t("collections_work_tasks_outcome_0_result_options_sent_label") },
              ],
              admin: {
                description: t("collections_work_tasks_outcome_0_result_description"),
                placeholder: words(t("collections_work_tasks_outcome_0_result_placeholder")),
              },
            },
            {
              name: "nextDate",
              type: "date",
              label: t("collections_work_tasks_outcome_0_next_date_label"),
              admin: { description: t("collections_work_tasks_outcome_0_next_date_description") },
            },
          ],
        },
        {
          name: "note",
          type: "textarea",
          label: t("collections_work_tasks_outcome_note_label"),
          localized: true,
          admin: {
            description: t("collections_work_tasks_outcome_note_description"),
            placeholder: t("collections_work_tasks_outcome_note_placeholder"),
          },
        },
      ],
    },
    {
      name: "owner",
      type: "relationship",
      label: t("collections_work_tasks_owner_label"),
      relationTo: "users",
      required: true,
      admin: {
        position: "sidebar",
        description: t("collections_work_tasks_owner_description"),
        placeholder: words(t("collections_work_tasks_owner_placeholder")),
      },
    },
    {
      name: "status",
      type: "select",
      label: t("collections_work_tasks_status_label"),
      defaultValue: "Open",
      options: [
        { value: "Open", label: t("collections_work_tasks_status_options_open_label") },
        { value: "Done", label: t("collections_work_tasks_status_options_done_label") },
        { value: "Skipped", label: t("collections_work_tasks_status_options_skipped_label") },
        { value: "Cancelled", label: t("collections_work_tasks_status_options_cancelled_label") },
      ],
      custom: tones({ Open: "info", Done: "success", Skipped: "neutral", Cancelled: "neutral" }),
      admin: {
        position: "sidebar",
        description: t("collections_work_tasks_status_description"),
        placeholder: words(t("collections_work_tasks_status_placeholder")),
      },
    },
    {
      name: "createdByRule",
      type: "text",
      label: t("collections_work_tasks_created_by_rule_label"),
      admin: {
        position: "sidebar",
        readOnly: true,
        description: t("collections_work_tasks_created_by_rule_description"),
      },
    },
    {
      name: "stopCondition",
      type: "text",
      label: t("collections_work_tasks_stop_condition_label"),
      localized: true,
      admin: {
        position: "sidebar",
        description: t("collections_work_tasks_stop_condition_description"),
        placeholder: t("collections_work_tasks_stop_condition_placeholder"),
      },
    },
  ],
};

const retry = (label: Words, when: Record<string, unknown>): CollectionAction => ({
  label: asText(label),
  when,
  call: { path: "/automations/retry/$row.id" },
  reply: true,
});

export const IntegrationExceptions: CollectionConfig = {
  slug: "integration-exceptions",
  labels: {
    singular: t("collections_work_integration_exceptions_labels_singular"),
    plural: t("collections_work_integration_exceptions_labels_plural"),
  },
  admin: {
    useAsTitle: "summary",
    defaultColumns: ["occurredAt", "source", "summary", "status", "retries"],
    group: t("collections_work_integration_exceptions_group"),
  },
  defaultSort: "-occurredAt",
  custom: {
    actions: [
      retry(t("collections_work_integration_exceptions_custom_actions_0"), { status: { equals: "Open" } }),
      retry(t("collections_work_integration_exceptions_custom_actions_1"), {
        status: { in: ["Resolved", "Auto-resolved", "Ignored"] },
      }),
      {
        label: words(t("collections_work_integration_exceptions_custom_actions_2_label")),
        when: { status: { equals: "Waiting for review" } },
        call: { path: "/automations/review/$row.id", body: {} },
        confirm: {
          heading: words(t("collections_work_integration_exceptions_custom_actions_2_confirm_heading")),
          text: words(t("collections_work_integration_exceptions_custom_actions_2_confirm_text")),
          label: words(t("collections_work_integration_exceptions_custom_actions_2_confirm_label")),
        },
        done: words(t("collections_work_integration_exceptions_custom_actions_2_done")),
        reply: true,
      },
    ],
  } satisfies CollectionSettings,
  access: { read: loggedIn, create: loggedIn, update: loggedIn, delete: management },
  fields: [
    {
      type: "row",
      fields: [
        {
          name: "occurredAt",
          type: "date",
          label: t("collections_work_integration_exceptions_0_occurred_at_label"),
          required: true,
          admin: {
            date: { pickerAppearance: "dayAndTime" },
            description: t("collections_work_integration_exceptions_0_occurred_at_description"),
          },
        },
        {
          name: "source",
          type: "select",
          label: t("collections_work_integration_exceptions_0_source_label"),
          required: true,
          options: [
            { value: "Outlook", label: t("collections_work_integration_exceptions_0_source_options_outlook_label") },
            { value: "Gmail", label: t("collections_work_integration_exceptions_0_source_options_gmail_label") },
            {
              value: "Website form",
              label: t("collections_work_integration_exceptions_0_source_options_website_form_label"),
            },
            {
              value: "AI extraction",
              label: t("collections_work_integration_exceptions_0_source_options_ai_extraction_label"),
            },
            {
              value: "E-invoicing",
              label: t("collections_work_integration_exceptions_0_source_options_e_invoicing_label"),
            },
            {
              value: "Automation rule",
              label: t("collections_work_integration_exceptions_0_source_options_automation_rule_label"),
            },
            { value: "Import", label: t("collections_work_integration_exceptions_0_source_options_import_label") },
          ],
          admin: {
            description: t("collections_work_integration_exceptions_0_source_description"),
            placeholder: words(t("collections_work_integration_exceptions_0_source_placeholder")),
          },
        },
      ],
    },
    {
      name: "summary",
      type: "text",
      label: t("collections_work_integration_exceptions_summary_label"),
      localized: true,
      required: true,
      admin: {
        description: t("collections_work_integration_exceptions_summary_description"),
        placeholder: t("collections_work_integration_exceptions_summary_placeholder"),
      },
    },
    {
      name: "impact",
      type: "text",
      label: t("collections_work_integration_exceptions_impact_label"),
      localized: true,
      admin: {
        description: t("collections_work_integration_exceptions_impact_description"),
        placeholder: t("collections_work_integration_exceptions_impact_placeholder"),
      },
    },
    {
      name: "idempotencyKey",
      type: "text",
      label: t("collections_work_integration_exceptions_idempotency_key_label"),
      admin: {
        description: t("collections_work_integration_exceptions_idempotency_key_description"),
        placeholder: t("collections_work_integration_exceptions_idempotency_key_placeholder"),
      },
      custom: {
        about: t("collections_work_integration_exceptions_idempotency_key_custom_about"),
      },
    },
    {
      name: "payload",
      type: "json",
      label: t("collections_work_integration_exceptions_payload_label"),
      admin: { description: t("collections_work_integration_exceptions_payload_description") },
    },
    {
      type: "row",
      fields: [
        {
          name: "retries",
          type: "number",
          label: t("collections_work_integration_exceptions_5_retries_label"),
          min: 0,
          defaultValue: 0,
          admin: {
            description: t("collections_work_integration_exceptions_5_retries_description"),
            placeholder: t("collections_work_integration_exceptions_5_retries_placeholder"),
          },
        },
        {
          name: "lastRetryAt",
          type: "date",
          label: t("collections_work_integration_exceptions_5_last_retry_at_label"),
          admin: { description: t("collections_work_integration_exceptions_5_last_retry_at_description") },
        },
      ],
    },
    {
      name: "status",
      type: "select",
      label: t("collections_work_integration_exceptions_status_label"),
      defaultValue: "Open",
      options: [
        { value: "Open", label: t("collections_work_integration_exceptions_status_options_open_label") },
        {
          value: "Waiting for review",
          label: t("collections_work_integration_exceptions_status_options_waiting_for_review_label"),
        },
        { value: "Resolved", label: t("collections_work_integration_exceptions_status_options_resolved_label") },
        {
          value: "Auto-resolved",
          label: t("collections_work_integration_exceptions_status_options_auto_resolved_label"),
        },
        { value: "Ignored", label: t("collections_work_integration_exceptions_status_options_ignored_label") },
      ],
      custom: tones({
        Open: "error",
        "Waiting for review": "warning",
        Resolved: "success",
        "Auto-resolved": "success",
        Ignored: "neutral",
      }),
      admin: {
        position: "sidebar",
        description: t("collections_work_integration_exceptions_status_description"),
        placeholder: words(t("collections_work_integration_exceptions_status_placeholder")),
      },
    },
    {
      name: "resolvedBy",
      type: "relationship",
      label: t("collections_work_integration_exceptions_resolved_by_label"),
      relationTo: "users",
      admin: {
        position: "sidebar",
        description: t("collections_work_integration_exceptions_resolved_by_description"),
        placeholder: words(t("collections_work_integration_exceptions_resolved_by_placeholder")),
      },
    },
  ],
};

export const AI_TASKS = [
  "Read an email",
  "Read an attachment",
  "Match a reply",
  "Check an offer",
  "Draft a handover",
  "Write the briefing",
  "Answer a question",
  "Draft a reminder",
] as const;

export const AiCalls: CollectionConfig = {
  slug: "ai-calls",
  labels: {
    singular: t("collections_work_ai_calls_labels_singular"),
    plural: t("collections_work_ai_calls_labels_plural"),
  },
  admin: {
    useAsTitle: "subject",
    defaultColumns: ["at", "task", "subject", "case", "confidence", "outcome"],
    group: t("collections_work_ai_calls_group"),
  },
  defaultSort: "-at",
  access: { read: loggedIn, create: loggedIn, update: management, delete: () => false },
  fields: [
    {
      type: "row",
      fields: [
        {
          name: "at",
          type: "date",
          label: t("collections_work_ai_calls_0_at_label"),
          required: true,
          admin: {
            date: { pickerAppearance: "dayAndTime" },
            description: t("collections_work_ai_calls_0_at_description"),
          },
        },
        {
          name: "task",
          type: "select",
          label: t("collections_work_ai_calls_0_task_label"),
          required: true,
          options: choices(AI_TASKS, {
            "Read an email": "قراءة بريد",
            "Read an attachment": "قراءة مرفق",
            "Match a reply": "مطابقة رد",
            "Check an offer": "فحص عرض",
            "Draft a handover": "صياغة مذكرة تسليم",
            "Write the briefing": "كتابة الملخص",
            "Answer a question": "الإجابة عن سؤال",
            "Draft a reminder": "صياغة تذكير",
          }),
          admin: {
            description: t("collections_work_ai_calls_0_task_description"),
            placeholder: words(t("collections_work_ai_calls_0_task_placeholder")),
          },
        },
      ],
    },
    {
      name: "subject",
      type: "text",
      label: t("collections_work_ai_calls_subject_label"),
      localized: true,
      required: true,
      admin: {
        description: t("collections_work_ai_calls_subject_description"),
        placeholder: t("collections_work_ai_calls_subject_placeholder"),
      },
    },
    {
      name: "case",
      type: "relationship",
      label: t("collections_work_ai_calls_case_label"),
      relationTo: "cases",
      admin: {
        description: t("collections_work_ai_calls_case_description"),
        placeholder: words(t("collections_work_ai_calls_case_placeholder")),
      },
    },
    {
      type: "row",
      fields: [
        {
          name: "confidence",
          type: "number",
          label: t("collections_work_ai_calls_3_confidence_label"),
          min: 0,
          max: 1,
          admin: {
            step: 0.01,
            description: t("collections_work_ai_calls_3_confidence_description"),
            placeholder: t("collections_work_ai_calls_3_confidence_placeholder"),
          },
        },
        {
          name: "values",
          type: "number",
          label: t("collections_work_ai_calls_3_values_label"),
          min: 0,
          admin: {
            description: t("collections_work_ai_calls_3_values_description"),
            placeholder: t("collections_work_ai_calls_3_values_placeholder"),
          },
        },
        {
          name: "seconds",
          type: "number",
          label: t("collections_work_ai_calls_3_seconds_label"),
          min: 0,
          admin: {
            step: 0.1,
            description: t("collections_work_ai_calls_3_seconds_description"),
            placeholder: t("collections_work_ai_calls_3_seconds_placeholder"),
          },
        },
      ],
    },
    {
      name: "model",
      type: "text",
      label: t("collections_work_ai_calls_model_label"),
      admin: {
        description: t("collections_work_ai_calls_model_description"),
        placeholder: t("collections_work_ai_calls_model_placeholder"),
      },
    },
    {
      name: "outcome",
      type: "select",
      label: t("collections_work_ai_calls_outcome_label"),
      required: true,
      defaultValue: "Applied automatically",
      options: [
        {
          value: "Applied automatically",
          label: t("collections_work_ai_calls_outcome_options_applied_automatically_label"),
        },
        {
          value: "Confirmed by a person",
          label: t("collections_work_ai_calls_outcome_options_confirmed_by_a_person_label"),
        },
        {
          value: "Corrected by a person",
          label: t("collections_work_ai_calls_outcome_options_corrected_by_a_person_label"),
        },
        { value: "Rejected", label: t("collections_work_ai_calls_outcome_options_rejected_label") },
        { value: "Waiting for review", label: t("collections_work_ai_calls_outcome_options_waiting_for_review_label") },
      ],
      custom: tones({
        "Applied automatically": "success",
        "Confirmed by a person": "success",
        "Corrected by a person": "info",
        Rejected: "error",
        "Waiting for review": "warning",
      }),
      admin: {
        position: "sidebar",
        description: t("collections_work_ai_calls_outcome_description"),
        placeholder: words(t("collections_work_ai_calls_outcome_placeholder")),
      },
    },
    {
      name: "reviewedBy",
      type: "relationship",
      label: t("collections_work_ai_calls_reviewed_by_label"),
      relationTo: "users",
      admin: {
        position: "sidebar",
        description: t("collections_work_ai_calls_reviewed_by_description"),
        placeholder: words(t("collections_work_ai_calls_reviewed_by_placeholder")),
      },
    },
  ],
};
