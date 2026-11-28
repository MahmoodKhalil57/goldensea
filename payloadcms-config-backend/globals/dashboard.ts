import type { Config } from "../../lib/config.ts";
import { t } from "../../lib/i18n.ts";
import type { GlobalConfig } from "payload";
import { ROLE_OPTIONS } from "../collections/shared.ts";
import { words } from "../../lib/collections.ts";

export const Assistant: Config<GlobalConfig> = {
  slug: "assistant",
  label: t("globals_dashboard_assistant_label"),
  admin: {
    group: t("globals_dashboard_assistant_group"),
    description: t("globals_dashboard_assistant_description"),
  },
  access: { read: "#backend.globals.dashboard.assistantAccessRead", update: "#lib.collections.management" },
  fields: [
    {
      name: "name",
      type: "text",
      label: t("globals_dashboard_assistant_name_label"),
      required: true,
      defaultValue: "Assistant",
      admin: {
        description: t("globals_dashboard_assistant_name_description"),
        placeholder: t("globals_dashboard_assistant_name_placeholder"),
      },
    },
    {
      name: "business",
      type: "text",
      localized: true,
      label: t("globals_dashboard_assistant_business_label"),
      admin: {
        description: t("globals_dashboard_assistant_business_description"),
        placeholder: t("globals_dashboard_assistant_business_placeholder"),
      },
    },
    {
      name: "ask",
      type: "text",
      label: t("globals_dashboard_assistant_ask_label"),
      defaultValue: "/ask",
      admin: {
        description: t("globals_dashboard_assistant_ask_description"),
        placeholder: t("globals_dashboard_assistant_ask_placeholder"),
      },
    },
    {
      name: "roleNotes",
      type: "array",
      label: t("globals_dashboard_assistant_role_notes_label"),
      admin: {
        description: t("globals_dashboard_assistant_role_notes_description"),
      },
      fields: [
        {
          name: "role",
          type: "select",
          label: t("globals_dashboard_assistant_role_notes_role_label"),
          options: ROLE_OPTIONS,
          required: true,
          admin: {
            description: t("globals_dashboard_assistant_role_notes_role_description"),
            placeholder: words(t("globals_dashboard_assistant_role_notes_role_placeholder")),
          },
        },
        {
          name: "note",
          type: "textarea",
          label: t("globals_dashboard_assistant_role_notes_note_label"),
          localized: true,
          required: true,
          admin: {
            description: t("globals_dashboard_assistant_role_notes_note_description"),
            placeholder: t("globals_dashboard_assistant_role_notes_note_placeholder"),
          },
        },
        {
          name: "suggestions",
          type: "text",
          localized: true,
          hasMany: true,
          label: t("globals_dashboard_assistant_role_notes_suggestions_label"),
          admin: {
            description: t("globals_dashboard_assistant_role_notes_suggestions_description"),
            placeholder: t("globals_dashboard_assistant_role_notes_suggestions_placeholder"),
          },
        },
      ],
    },
    {
      name: "suggestions",
      type: "text",
      localized: true,
      hasMany: true,
      label: t("globals_dashboard_assistant_suggestions_label"),
      admin: {
        description: t("globals_dashboard_assistant_suggestions_description"),
        placeholder: t("globals_dashboard_assistant_suggestions_placeholder"),
      },
    },
    {
      type: "collapsible",
      label: t("globals_dashboard_assistant_5_label"),
      admin: { initCollapsed: true },
      fields: [
        {
          name: "mainRecord",
          type: "text",
          label: t("globals_dashboard_assistant_5_main_record_label"),
          admin: {
            description: t("globals_dashboard_assistant_5_main_record_description"),
            placeholder: t("globals_dashboard_assistant_5_main_record_placeholder"),
          },
        },
        {
          name: "recordPattern",
          type: "text",
          label: t("globals_dashboard_assistant_5_record_pattern_label"),
          admin: {
            description: t("globals_dashboard_assistant_5_record_pattern_description"),
            placeholder: t("globals_dashboard_assistant_5_record_pattern_placeholder"),
          },
        },
        {
          name: "businessKeywords",
          type: "text",
          hasMany: true,
          label: t("globals_dashboard_assistant_5_business_keywords_label"),
          admin: {
            description: t("globals_dashboard_assistant_5_business_keywords_description"),
            placeholder: t("globals_dashboard_assistant_5_business_keywords_placeholder"),
          },
        },
        {
          name: "examples",
          type: "array",
          label: t("globals_dashboard_assistant_5_examples_label"),
          admin: {
            description: t("globals_dashboard_assistant_5_examples_description"),
          },
          custom: {
            about: t("globals_dashboard_assistant_5_examples_custom_about"),
          },
          fields: [
            {
              type: "row",
              fields: [
                {
                  name: "question",
                  type: "text",
                  label: t("globals_dashboard_assistant_5_examples_question_label"),
                  required: true,
                  admin: {
                    width: "50%",
                    description: t("globals_dashboard_assistant_5_examples_question_description"),
                    placeholder: t("globals_dashboard_assistant_5_examples_question_placeholder"),
                  },
                },
                {
                  name: "kind",
                  type: "select",
                  label: t("globals_dashboard_assistant_5_examples_kind_label"),
                  required: true,
                  admin: {
                    width: "25%",
                    description: t("globals_dashboard_assistant_5_examples_kind_description"),
                    placeholder: words(t("globals_dashboard_assistant_5_examples_kind_placeholder")),
                  },
                  options: [
                    {
                      label: t("globals_dashboard_assistant_5_examples_kind_options_open_page_label"),
                      value: "open_page",
                    },
                    {
                      label: t("globals_dashboard_assistant_5_examples_kind_options_what_is_on_screen_label"),
                      value: "what_is_on_screen",
                    },
                    { label: t("globals_dashboard_assistant_5_examples_kind_options_my_day_label"), value: "my_day" },
                    {
                      label: t("globals_dashboard_assistant_5_examples_kind_options_record_status_label"),
                      value: "record_status",
                    },
                    { label: t("globals_dashboard_assistant_5_examples_kind_options_find_label"), value: "find" },
                    {
                      label: t("globals_dashboard_assistant_5_examples_kind_options_ask_records_label"),
                      value: "ask_records",
                    },
                    {
                      label: t("globals_dashboard_assistant_5_examples_kind_options_platform_guide_label"),
                      value: "platform_guide",
                    },
                  ],
                },
                {
                  name: "argument",
                  type: "text",
                  label: t("globals_dashboard_assistant_5_examples_argument_label"),
                  admin: {
                    width: "25%",
                    description: t("globals_dashboard_assistant_5_examples_argument_description"),
                    placeholder: t("globals_dashboard_assistant_5_examples_argument_placeholder"),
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
