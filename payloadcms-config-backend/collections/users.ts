import type { Config } from "../../lib/config.ts";
import { t } from "../../lib/i18n.ts";
import type { CollectionConfig } from "payload";
import { ROLE_OPTIONS } from "./shared.ts";
import { words } from "../../lib/collections.ts";

export const Users: Config<CollectionConfig> = {
  slug: "users",
  labels: {
    singular: t("collections_users_users_labels_singular"),
    plural: t("collections_users_users_labels_plural"),
  },
  auth: true,
  admin: {
    useAsTitle: "name",
    defaultColumns: ["name", "email", "role", "office"],
    group: t("collections_users_users_group"),
  },
  access: {
    read: "#backend.collections.users.usersAccessRead",
    create: "#backend.collections.users.usersAccessCreate",
    update: "#backend.collections.users.usersAccessUpdate",
    delete: "#backend.collections.users.usersAccessDelete",
  },
  fields: [
    {
      name: "name",
      type: "text",
      label: t("collections_users_users_name_label"),
      required: true,
      admin: {
        description: t("collections_users_users_name_description"),
        placeholder: t("collections_users_users_name_placeholder"),
      },
    },
    {
      name: "initials",
      type: "text",
      label: t("collections_users_users_initials_label"),
      maxLength: 3,
      admin: {
        position: "sidebar",
        description: t("collections_users_users_initials_description"),
        placeholder: t("collections_users_users_initials_placeholder"),
      },
    },
    {
      name: "role",
      type: "select",
      label: t("collections_users_users_role_label"),
      required: true,
      defaultValue: "sales",
      options: ROLE_OPTIONS,
      access: { update: "#backend.collections.users.usersRoleAccessUpdate" },
      admin: {
        description: t("collections_users_users_role_description"),
        placeholder: words(t("collections_users_users_role_placeholder")),
      },
      custom: {
        about: t("collections_users_users_role_custom_about"),
      },
    },
    {
      type: "row",
      fields: [
        {
          name: "phone",
          type: "text",
          label: t("collections_users_users_3_phone_label"),
          admin: {
            description: t("collections_users_users_3_phone_description"),
            placeholder: t("collections_users_users_3_phone_placeholder"),
          },
        },
        {
          name: "office",
          type: "select",
          label: t("collections_users_users_3_office_label"),
          options: [
            { value: "Cairo", label: t("collections_users_users_3_office_options_cairo_label") },
            { value: "Alexandria", label: t("collections_users_users_3_office_options_alexandria_label") },
            { value: "Greece", label: t("collections_users_users_3_office_options_greece_label") },
            { value: "US", label: t("collections_users_users_3_office_options_us_label") },
          ],
          admin: {
            description: t("collections_users_users_3_office_description"),
            placeholder: words(t("collections_users_users_3_office_placeholder")),
          },
        },
      ],
    },
    {
      name: "language",
      type: "select",
      label: t("collections_users_users_language_label"),
      defaultValue: "en",
      options: [
        { label: t("collections_users_users_language_options_en_label"), value: "en" },
        { label: t("collections_users_users_language_options_ar_label"), value: "ar" },
      ],
      admin: {
        position: "sidebar",
        description: t("collections_users_users_language_description"),
        placeholder: words(t("collections_users_users_language_placeholder")),
      },
    },
    {
      name: "notifications",
      type: "group",
      label: t("collections_users_users_notifications_label"),
      admin: { description: t("collections_users_users_notifications_description") },
      fields: [
        {
          name: "dailyBriefing",
          type: "checkbox",
          label: t("collections_users_users_notifications_daily_briefing_label"),
          defaultValue: true,
          admin: {
            description: t("collections_users_users_notifications_daily_briefing_description"),
          },
        },
        {
          name: "afterHoursAlerts",
          type: "checkbox",
          label: t("collections_users_users_notifications_after_hours_alerts_label"),
          defaultValue: false,
          admin: {
            description: t("collections_users_users_notifications_after_hours_alerts_description"),
          },
        },
      ],
    },
    {
      name: "briefingSummarisedAt",
      type: "date",
      label: t("collections_users_users_briefing_summarised_at_label"),
      admin: {
        hidden: true,
        description: t("collections_users_users_briefing_summarised_at_description"),
      },
    },
  ],
};
