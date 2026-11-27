import { t } from "../i18n/index.ts";
import { field } from "saastemlycrm-design-system/payload";
import * as fields from "../../validators/fields.ts";
import type { CollectionConfig, Field, PayloadRequest } from "payload";
import {
  CURRENCIES,
  SUPPLIER_RFQ_STATUS_OPTIONS,
  caseRef,
  computed,
  inLanguage,
  costVisible,
  deskAccess,
  evidence,
  idOf,
  logActivity,
  scalar,
  type Words,
  words,
} from "./shared.ts";
import { formats, tones, type CollectionSettings } from "saastemlycrm-design-system/contracts";
import * as link from "../links.ts";
import { OPEN_RFQ_STATUSES } from "./shared.ts";

export { OPEN_RFQ_STATUSES } from "./shared.ts";
const REMINDERS = 2;

const AT = { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "UTC" } as const;
const AT_EN = new Intl.DateTimeFormat("en-GB", AT);
const AT_AR = new Intl.DateTimeFormat("ar-u-nu-latn", AT);

export function reminderState(r: Record<string, unknown>, req?: { locale?: unknown }): string {
  const n = Number(r.reminders) || 0;
  const say = (en: string, ar: string) => inLanguage(req, { en, ar });
  const sent = say(`${n} of ${REMINDERS}`, `${n} من ${REMINDERS}`);
  if (r.escalated) return `${sent} · ${say("escalated", "صُعّد")}`;
  if (!OPEN_RFQ_STATUSES.includes(String(r.status))) return `${sent} · ${say("stopped", "متوقف")}`;
  if (typeof r.nextReminderAt !== "string" || !r.nextReminderAt) return sent;
  const at = new Date(r.nextReminderAt);
  return `${sent} · ${say(`next ${AT_EN.format(at)}`, `التالي ${AT_AR.format(at)}`)}`;
}

export function urgencyOf(m: Record<string, unknown>): number {
  const text = `${scalar(m.subject)}\n${scalar(m.body)}`;
  const status = scalar(m.status);
  let n = status === "Needs review" ? 3 : status === "New" ? 2 : 1;
  if (/\burgent|\basap\b|immediately|within 24\s*h|\btoday\b|tonight/i.test(text)) n += 2;
  if (/complain|cancel|\bstop\b|damaged|wrong (item|delivery)/i.test(text)) n += 2;
  return Math.min(5, n);
}

const CHANNEL_WORDS: Record<string, { en: string; ar: string }> = {
  WhatsApp: t("collections_sourcing_channel_words_whats_app"),
  Phone: t("collections_sourcing_channel_words_phone"),
  "Customer portal": t("collections_sourcing_channel_words_customer_portal"),
};

const RFQ_STATUS_AR: Record<string, string> = Object.fromEntries(
  SUPPLIER_RFQ_STATUS_OPTIONS.map((o) => [o.value, o.label.ar]),
);

const SURE = 85;

const percentOf = (tonePath?: string, label: Words = t("collections_sourcing_percent_of")): Field => ({
  name: "confidencePct",
  type: "number",
  label,
  virtual: true,
  admin: {
    readOnly: true,
    description: t("collections_sourcing_percent_of_description"),
  },
  custom: {
    ...formats.percent(0),
    ...(tonePath
      ? {
          toneWhen: [
            { when: { [tonePath]: { greater_than_equal: SURE } }, tone: "success" },
            { when: { [tonePath]: { greater_than_equal: 60 } }, tone: "warning" },
            { when: { [tonePath]: { exists: true } }, tone: "error" },
          ],
        }
      : {}),
  },
  hooks: {
    afterRead: [
      ({ siblingData }: { siblingData?: Record<string, unknown> }) =>
        typeof siblingData?.confidence === "number" ? Math.round(siblingData.confidence * 100) : undefined,
    ],
  },
});

const confidenceField = (hint: Words): Field => ({
  name: "confidence",
  type: "number",
  label: t("collections_sourcing_confidence_field_label"),
  min: 0,
  max: 1,
  admin: { description: hint, placeholder: t("collections_sourcing_confidence_field_placeholder") },
});

async function historyApproved(req: PayloadRequest): Promise<boolean> {
  const ctx = (req.context ??= {}) as { historyApproved?: Promise<boolean> };
  ctx.historyApproved ??= req.payload
    .findGlobal({ slug: "integrations" as never, depth: 0 } as never)
    .then((g) => {
      const imp = ((g as Record<string, unknown>).emailImport ?? {}) as Record<string, unknown>;
      return ["Approved", "Running", "Done"].includes(scalar(imp.status)) && Boolean(idOf(imp.approvedBy));
    })
    .catch(() => false);
  return ctx.historyApproved;
}

export const SOURCING_ROLES = ["supply-chain", "management"];
const LIVE = { source: { not_equals: "History import" } };
const NEEDS_REVIEW = { ...LIVE, status: { equals: "Needs review" } };
const LINKED = { ...LIVE, status: { equals: "Linked" }, "match.case": { exists: true } };
const review = (decision: "link" | "not-related", caseId?: string) => ({
  path: "/inbox/$row.id/review",
  body: caseId ? { decision, case: caseId } : { decision },
});
const HISTORY = (decision: "confirm" | "reject") => ({
  call: { path: "/inbox-history/review/$row.id", body: { decision } },
  done:
    decision === "confirm"
      ? words(t("collections_sourcing_history_done"))
      : words(t("collections_sourcing_history_done_2")),
});
const CHANGEABLE = { source: { equals: "History import" }, "history.locked": { not_equals: true } };

export const IntakeMessages: CollectionConfig = {
  slug: "intake-messages",
  labels: {
    singular: t("collections_sourcing_intake_messages_labels_singular"),
    plural: t("collections_sourcing_intake_messages_labels_plural"),
  },
  custom: {
    actions: [
      {
        label: words(t("collections_sourcing_intake_messages_custom_actions_0_label")),
        main: true,
        roles: SOURCING_ROLES,
        when: { ...NEEDS_REVIEW, "match.case": { exists: true } },
        call: review("link", "$row.match.case.id"),
        done: words(t("collections_sourcing_intake_messages_custom_actions_0_done")),
      },
      {
        label: words(t("collections_sourcing_intake_messages_custom_actions_1_label")),
        roles: SOURCING_ROLES,
        when: NEEDS_REVIEW,
        each: "candidates",
        call: review("link", "$item.case.id"),
        done: words(t("collections_sourcing_intake_messages_custom_actions_1_done")),
      },
      {
        label: words(t("collections_sourcing_intake_messages_custom_actions_2_label")),
        roles: SOURCING_ROLES,
        when: NEEDS_REVIEW,
        call: review("not-related"),
        done: words(t("collections_sourcing_intake_messages_custom_actions_2_done")),
      },
      {
        label: words(t("collections_sourcing_intake_messages_custom_actions_3_label")),
        when: { ...LINKED, classification: { equals: "Supplier reply" } },
        href: link.doc("cases", "$row.match.case", "rfqs"),
      },
      {
        label: words(t("collections_sourcing_intake_messages_custom_actions_4_label")),
        main: true,
        when: LINKED,
        href: link.doc("cases", "$row.match.case"),
      },
      {
        label: words(t("collections_sourcing_intake_messages_custom_actions_5_label")),
        when: { ...CHANGEABLE, "history.decision": { exists: false } },
        ...HISTORY("confirm"),
      },
      {
        label: words(t("collections_sourcing_intake_messages_custom_actions_6_label")),
        when: { ...CHANGEABLE, "history.decision": { exists: false } },
        ...HISTORY("reject"),
      },
      {
        label: words(t("collections_sourcing_intake_messages_custom_actions_7_label")),
        when: { ...CHANGEABLE, "history.decision": { equals: "Confirmed" } },
        ...HISTORY("reject"),
      },
      {
        label: words(t("collections_sourcing_intake_messages_custom_actions_8_label")),
        when: { ...CHANGEABLE, "history.decision": { equals: "Rejected" } },
        ...HISTORY("confirm"),
      },
    ],
  } satisfies CollectionSettings,
  admin: {
    useAsTitle: "subject",
    defaultColumns: ["subject", "fromName", "channel", "classification", "status", "receivedAt"],
    group: t("collections_sourcing_intake_messages_group"),
  },
  defaultSort: "-receivedAt",
  access: { ...deskAccess, read: ({ req }) => Boolean(req.user) },
  hooks: {
    beforeChange: [
      ({ data, originalDoc }) => {
        data.urgency = urgencyOf({ ...originalDoc, ...data });
        return data;
      },
    ],
  },
  fields: [
    {
      type: "tabs",
      tabs: [
        {
          label: t("collections_sourcing_intake_messages_0_0_label"),
          fields: [
            {
              type: "row",
              fields: [
                {
                  name: "channel",
                  type: "select",
                  label: t("collections_sourcing_intake_messages_0_0_0_channel_label"),
                  required: true,
                  options: [
                    {
                      value: "Email",
                      label: t("collections_sourcing_intake_messages_0_0_0_channel_options_email_label"),
                    },
                    {
                      value: "Website form",
                      label: t("collections_sourcing_intake_messages_0_0_0_channel_options_website_form_label"),
                    },
                    {
                      value: "WhatsApp",
                      label: t("collections_sourcing_intake_messages_0_0_0_channel_options_whats_app_label"),
                    },
                    {
                      value: "Phone",
                      label: t("collections_sourcing_intake_messages_0_0_0_channel_options_phone_label"),
                    },
                    {
                      value: "Customer portal",
                      label: t("collections_sourcing_intake_messages_0_0_0_channel_options_customer_portal_label"),
                    },
                  ],
                  admin: {
                    description: t("collections_sourcing_intake_messages_0_0_0_channel_description"),
                    placeholder: words(t("collections_sourcing_intake_messages_0_0_0_channel_placeholder")),
                  },
                },
                {
                  name: "mailbox",
                  type: "text",
                  label: t("collections_sourcing_intake_messages_0_0_0_mailbox_label"),
                  admin: {
                    description: t("collections_sourcing_intake_messages_0_0_0_mailbox_description"),
                    placeholder: t("collections_sourcing_intake_messages_0_0_0_mailbox_placeholder"),
                  },
                },
                {
                  name: "receivedAt",
                  type: "date",
                  label: t("collections_sourcing_intake_messages_0_0_0_received_at_label"),
                  required: true,
                  admin: {
                    description: t("collections_sourcing_intake_messages_0_0_0_received_at_description"),
                    date: { pickerAppearance: "dayAndTime" },
                  },
                },
              ],
            },
            {
              type: "row",
              fields: [
                {
                  name: "from",
                  type: "text",
                  label: t("collections_sourcing_intake_messages_0_0_1_from_label"),
                  required: true,
                  admin: {
                    description: t("collections_sourcing_intake_messages_0_0_1_from_description"),
                    placeholder: t("collections_sourcing_intake_messages_0_0_1_from_placeholder"),
                  },
                },
                {
                  name: "fromName",
                  type: "text",
                  label: t("collections_sourcing_intake_messages_0_0_1_from_name_label"),
                  admin: {
                    description: t("collections_sourcing_intake_messages_0_0_1_from_name_description"),
                    placeholder: t("collections_sourcing_intake_messages_0_0_1_from_name_placeholder"),
                  },
                },
              ],
            },
            {
              name: "subject",
              type: "text",
              label: t("collections_sourcing_intake_messages_0_0_subject_label"),
              required: true,
              admin: {
                description: t("collections_sourcing_intake_messages_0_0_subject_description"),
                placeholder: t("collections_sourcing_intake_messages_0_0_subject_placeholder"),
              },
            },
            {
              name: "body",
              type: "textarea",
              label: t("collections_sourcing_intake_messages_0_0_body_label"),
              admin: {
                description: t("collections_sourcing_intake_messages_0_0_body_description"),
                placeholder: t("collections_sourcing_intake_messages_0_0_body_placeholder"),
              },
            },
            {
              name: "attachments",
              type: "upload",
              label: t("collections_sourcing_intake_messages_0_0_attachments_label"),
              relationTo: "media",
              hasMany: true,
              admin: {
                description: t("collections_sourcing_intake_messages_0_0_attachments_description"),
              },
            },
            {
              name: "files",
              type: "array",
              label: t("collections_sourcing_intake_messages_0_0_files_label"),
              labels: {
                singular: t("collections_sourcing_intake_messages_0_0_files_labels_singular"),
                plural: t("collections_sourcing_intake_messages_0_0_files_labels_plural"),
              },
              admin: {
                description: t("collections_sourcing_intake_messages_0_0_files_description"),
              },
              fields: [
                {
                  type: "row",
                  fields: [
                    {
                      name: "name",
                      type: "text",
                      label: t("collections_sourcing_intake_messages_0_0_files_name_label"),
                      required: true,
                      admin: {
                        description: t("collections_sourcing_intake_messages_0_0_files_name_description"),
                        placeholder: t("collections_sourcing_intake_messages_0_0_files_name_placeholder"),
                      },
                    },
                    {
                      name: "kind",
                      type: "select",
                      label: t("collections_sourcing_intake_messages_0_0_files_kind_label"),
                      options: [
                        {
                          value: "Excel",
                          label: t("collections_sourcing_intake_messages_0_0_files_kind_options_excel_label"),
                        },
                        {
                          value: "PDF",
                          label: t("collections_sourcing_intake_messages_0_0_files_kind_options_pdf_label"),
                        },
                        {
                          value: "Word",
                          label: t("collections_sourcing_intake_messages_0_0_files_kind_options_word_label"),
                        },
                        {
                          value: "Image",
                          label: t("collections_sourcing_intake_messages_0_0_files_kind_options_image_label"),
                        },
                        {
                          value: "Other",
                          label: t("collections_sourcing_intake_messages_0_0_files_kind_options_other_label"),
                        },
                      ],
                      admin: {
                        description: t("collections_sourcing_intake_messages_0_0_files_kind_description"),
                        placeholder: words(t("collections_sourcing_intake_messages_0_0_files_kind_placeholder")),
                      },
                    },
                    {
                      name: "note",
                      type: "text",
                      label: t("collections_sourcing_intake_messages_0_0_files_note_label"),
                      admin: {
                        description: t("collections_sourcing_intake_messages_0_0_files_note_description"),
                        placeholder: t("collections_sourcing_intake_messages_0_0_files_note_placeholder"),
                      },
                    },
                  ],
                },
              ],
            },
            {
              name: "messageId",
              type: "text",
              label: t("collections_sourcing_intake_messages_0_0_message_id_label"),
              unique: true,
              admin: {
                readOnly: true,
                description: t("collections_sourcing_intake_messages_0_0_message_id_description"),
              },
            },
            {
              name: "attachmentHash",
              type: "text",
              label: t("collections_sourcing_intake_messages_0_0_attachment_hash_label"),
              admin: {
                readOnly: true,
                description: t("collections_sourcing_intake_messages_0_0_attachment_hash_description"),
              },
            },
            {
              name: "scenario",
              type: "text",
              admin: {
                hidden: true,
                description: t("collections_sourcing_intake_messages_0_0_scenario_description"),
              },
            },
          ],
        },
        {
          label: t("collections_sourcing_intake_messages_0_1_label"),
          fields: [
            {
              name: "extraction",
              type: "group",
              label: t("collections_sourcing_intake_messages_0_1_extraction_label"),
              admin: {
                description: t("collections_sourcing_intake_messages_0_1_extraction_description"),
              },
              fields: [
                {
                  name: "header",
                  type: "array",
                  label: t("collections_sourcing_intake_messages_0_1_extraction_header_label"),
                  labels: {
                    singular: t("collections_sourcing_intake_messages_0_1_extraction_header_labels_singular"),
                    plural: t("collections_sourcing_intake_messages_0_1_extraction_header_labels_plural"),
                  },
                  admin: {
                    description: t("collections_sourcing_intake_messages_0_1_extraction_header_description"),
                  },
                  fields: [
                    {
                      type: "row",
                      fields: [
                        {
                          name: "field",
                          type: "text",
                          label: t("collections_sourcing_intake_messages_0_1_extraction_header_field_label"),
                          required: true,
                          admin: {
                            description: t(
                              "collections_sourcing_intake_messages_0_1_extraction_header_field_description",
                            ),
                            placeholder: t(
                              "collections_sourcing_intake_messages_0_1_extraction_header_field_placeholder",
                            ),
                          },
                        },
                        {
                          name: "value",
                          type: "text",
                          label: t("collections_sourcing_intake_messages_0_1_extraction_header_value_label"),
                          admin: {
                            description: t(
                              "collections_sourcing_intake_messages_0_1_extraction_header_value_description",
                            ),
                            placeholder: t(
                              "collections_sourcing_intake_messages_0_1_extraction_header_value_placeholder",
                            ),
                          },
                        },
                        confidenceField(t("collections_sourcing_intake_messages_0_1_extraction_header_2")),
                      ],
                    },
                  ],
                },
                {
                  name: "lines",
                  type: "array",
                  label: t("collections_sourcing_intake_messages_0_1_extraction_lines_label"),
                  labels: {
                    singular: t("collections_sourcing_intake_messages_0_1_extraction_lines_labels_singular"),
                    plural: t("collections_sourcing_intake_messages_0_1_extraction_lines_labels_plural"),
                  },
                  admin: {
                    description: t("collections_sourcing_intake_messages_0_1_extraction_lines_description"),
                  },
                  fields: [
                    {
                      name: "description",
                      type: "text",
                      label: t("collections_sourcing_intake_messages_0_1_extraction_lines_description_label"),
                      required: true,
                      admin: {
                        description: t(
                          "collections_sourcing_intake_messages_0_1_extraction_lines_description_description",
                        ),
                        placeholder: t(
                          "collections_sourcing_intake_messages_0_1_extraction_lines_description_placeholder",
                        ),
                      },
                    },
                    {
                      type: "row",
                      fields: [
                        {
                          name: "brand",
                          type: "text",
                          label: t("collections_sourcing_intake_messages_0_1_extraction_lines_1_brand_label"),
                          admin: {
                            description: t(
                              "collections_sourcing_intake_messages_0_1_extraction_lines_1_brand_description",
                            ),
                            placeholder: t(
                              "collections_sourcing_intake_messages_0_1_extraction_lines_1_brand_placeholder",
                            ),
                          },
                        },
                        {
                          name: "partNo",
                          type: "text",
                          label: t("collections_sourcing_intake_messages_0_1_extraction_lines_1_part_no_label"),
                          admin: {
                            description: t(
                              "collections_sourcing_intake_messages_0_1_extraction_lines_1_part_no_description",
                            ),
                            placeholder: t(
                              "collections_sourcing_intake_messages_0_1_extraction_lines_1_part_no_placeholder",
                            ),
                          },
                        },
                        {
                          name: "impa",
                          type: "text",
                          label: t("collections_sourcing_intake_messages_0_1_extraction_lines_1_impa_label"),
                          admin: {
                            description: t(
                              "collections_sourcing_intake_messages_0_1_extraction_lines_1_impa_description",
                            ),
                            placeholder: t(
                              "collections_sourcing_intake_messages_0_1_extraction_lines_1_impa_placeholder",
                            ),
                          },
                        },
                        {
                          name: "issa",
                          type: "text",
                          label: t("collections_sourcing_intake_messages_0_1_extraction_lines_1_issa_label"),
                          admin: {
                            description: t(
                              "collections_sourcing_intake_messages_0_1_extraction_lines_1_issa_description",
                            ),
                            placeholder: t(
                              "collections_sourcing_intake_messages_0_1_extraction_lines_1_issa_placeholder",
                            ),
                          },
                        },
                        {
                          name: "qty",
                          type: "text",
                          label: t("collections_sourcing_intake_messages_0_1_extraction_lines_1_qty_label"),
                          admin: {
                            description: t(
                              "collections_sourcing_intake_messages_0_1_extraction_lines_1_qty_description",
                            ),
                            placeholder: t(
                              "collections_sourcing_intake_messages_0_1_extraction_lines_1_qty_placeholder",
                            ),
                          },
                        },
                        {
                          name: "unit",
                          type: "text",
                          label: t("collections_sourcing_intake_messages_0_1_extraction_lines_1_unit_label"),
                          admin: {
                            description: t(
                              "collections_sourcing_intake_messages_0_1_extraction_lines_1_unit_description",
                            ),
                            placeholder: t(
                              "collections_sourcing_intake_messages_0_1_extraction_lines_1_unit_placeholder",
                            ),
                          },
                        },
                        {
                          name: "brandRule",
                          type: "select",
                          label: t("collections_sourcing_intake_messages_0_1_extraction_lines_1_brand_rule_label"),
                          options: [
                            {
                              value: "Any",
                              label: t(
                                "collections_sourcing_intake_messages_0_1_extraction_lines_1_brand_rule_options_any_label",
                              ),
                            },
                            {
                              value: "Preferred brand",
                              label: t(
                                "collections_sourcing_intake_messages_0_1_extraction_lines_1_brand_rule_options_preferred_brand_label",
                              ),
                            },
                            {
                              value: "Exact brand",
                              label: t(
                                "collections_sourcing_intake_messages_0_1_extraction_lines_1_brand_rule_options_exact_brand_label",
                              ),
                            },
                          ],
                          admin: {
                            description: t(
                              "collections_sourcing_intake_messages_0_1_extraction_lines_1_brand_rule_description",
                            ),
                            placeholder: words(
                              t("collections_sourcing_intake_messages_0_1_extraction_lines_1_brand_rule_placeholder"),
                            ),
                          },
                          custom: {
                            about: t(
                              "collections_sourcing_intake_messages_0_1_extraction_lines_1_brand_rule_custom_about",
                            ),
                          },
                        },
                        confidenceField(t("collections_sourcing_intake_messages_0_1_extraction_lines_1_7")),
                      ],
                    },
                    {
                      type: "row",
                      fields: [
                        {
                          name: "store",
                          type: "text",
                          label: t("collections_sourcing_intake_messages_0_1_extraction_lines_2_store_label"),
                          admin: {
                            description: t(
                              "collections_sourcing_intake_messages_0_1_extraction_lines_2_store_description",
                            ),
                            placeholder: t(
                              "collections_sourcing_intake_messages_0_1_extraction_lines_2_store_placeholder",
                            ),
                          },
                        },
                        {
                          name: "source",
                          type: "text",
                          label: t("collections_sourcing_intake_messages_0_1_extraction_lines_2_source_label"),
                          admin: {
                            description: t(
                              "collections_sourcing_intake_messages_0_1_extraction_lines_2_source_description",
                            ),
                            placeholder: t(
                              "collections_sourcing_intake_messages_0_1_extraction_lines_2_source_placeholder",
                            ),
                          },
                        },
                        {
                          name: "flag",
                          type: "text",
                          label: t("collections_sourcing_intake_messages_0_1_extraction_lines_2_flag_label"),
                          admin: {
                            description: t(
                              "collections_sourcing_intake_messages_0_1_extraction_lines_2_flag_description",
                            ),
                            placeholder: t(
                              "collections_sourcing_intake_messages_0_1_extraction_lines_2_flag_placeholder",
                            ),
                          },
                        },
                      ],
                    },
                    {
                      name: "originalText",
                      type: "text",
                      label: t("collections_sourcing_intake_messages_0_1_extraction_lines_original_text_label"),
                      admin: {
                        description: t(
                          "collections_sourcing_intake_messages_0_1_extraction_lines_original_text_description",
                        ),
                        placeholder: t(
                          "collections_sourcing_intake_messages_0_1_extraction_lines_original_text_placeholder",
                        ),
                      },
                    },
                  ],
                },
                {
                  name: "missing",
                  type: "array",
                  label: t("collections_sourcing_intake_messages_0_1_extraction_missing_label"),
                  admin: {
                    description: t("collections_sourcing_intake_messages_0_1_extraction_missing_description"),
                  },
                  fields: [
                    {
                      name: "item",
                      type: "text",
                      label: t("collections_sourcing_intake_messages_0_1_extraction_missing_item_label"),
                      localized: true,
                      required: true,
                      admin: {
                        description: t("collections_sourcing_intake_messages_0_1_extraction_missing_item_description"),
                        placeholder: t("collections_sourcing_intake_messages_0_1_extraction_missing_item_placeholder"),
                      },
                    },
                  ],
                },
                {
                  name: "clarification",
                  type: "textarea",
                  localized: true,
                  label: t("collections_sourcing_intake_messages_0_1_extraction_clarification_label"),
                  admin: {
                    description: t("collections_sourcing_intake_messages_0_1_extraction_clarification_description"),
                    placeholder: t("collections_sourcing_intake_messages_0_1_extraction_clarification_placeholder"),
                  },
                },
                {
                  name: "assignment",
                  type: "group",
                  label: t("collections_sourcing_intake_messages_0_1_extraction_assignment_label"),
                  admin: {
                    description: t("collections_sourcing_intake_messages_0_1_extraction_assignment_description"),
                  },
                  fields: [
                    {
                      type: "row",
                      fields: [
                        {
                          name: "owner",
                          type: "relationship",
                          label: t("collections_sourcing_intake_messages_0_1_extraction_assignment_0_owner_label"),
                          relationTo: "users",
                          admin: {
                            description: t(
                              "collections_sourcing_intake_messages_0_1_extraction_assignment_0_owner_description",
                            ),
                            placeholder: words(
                              t("collections_sourcing_intake_messages_0_1_extraction_assignment_0_owner_placeholder"),
                            ),
                          },
                        },
                        {
                          name: "backup",
                          type: "relationship",
                          label: t("collections_sourcing_intake_messages_0_1_extraction_assignment_0_backup_label"),
                          relationTo: "users",
                          admin: {
                            description: t(
                              "collections_sourcing_intake_messages_0_1_extraction_assignment_0_backup_description",
                            ),
                            placeholder: words(
                              t("collections_sourcing_intake_messages_0_1_extraction_assignment_0_backup_placeholder"),
                            ),
                          },
                        },
                        {
                          name: "deadline",
                          type: "date",
                          label: t("collections_sourcing_intake_messages_0_1_extraction_assignment_0_deadline_label"),
                          admin: {
                            description: t(
                              "collections_sourcing_intake_messages_0_1_extraction_assignment_0_deadline_description",
                            ),
                          },
                        },
                      ],
                    },
                    {
                      name: "rule",
                      type: "text",
                      label: t("collections_sourcing_intake_messages_0_1_extraction_assignment_rule_label"),
                      admin: {
                        description: t(
                          "collections_sourcing_intake_messages_0_1_extraction_assignment_rule_description",
                        ),
                        placeholder: t(
                          "collections_sourcing_intake_messages_0_1_extraction_assignment_rule_placeholder",
                        ),
                      },
                    },
                  ],
                },
                {
                  name: "acknowledgement",
                  type: "group",
                  label: t("collections_sourcing_intake_messages_0_1_extraction_acknowledgement_label"),
                  admin: {
                    description: t("collections_sourcing_intake_messages_0_1_extraction_acknowledgement_description"),
                  },
                  fields: [
                    {
                      name: "subject",
                      type: "text",
                      label: t("collections_sourcing_intake_messages_0_1_extraction_acknowledgement_subject_label"),
                      localized: true,
                      admin: {
                        description: t(
                          "collections_sourcing_intake_messages_0_1_extraction_acknowledgement_subject_description",
                        ),
                        placeholder: t(
                          "collections_sourcing_intake_messages_0_1_extraction_acknowledgement_subject_placeholder",
                        ),
                      },
                    },
                    {
                      name: "body",
                      type: "textarea",
                      label: t("collections_sourcing_intake_messages_0_1_extraction_acknowledgement_body_label"),
                      localized: true,
                      admin: {
                        description: t(
                          "collections_sourcing_intake_messages_0_1_extraction_acknowledgement_body_description",
                        ),
                        placeholder: t(
                          "collections_sourcing_intake_messages_0_1_extraction_acknowledgement_body_placeholder",
                        ),
                      },
                    },
                    {
                      name: "manual",
                      type: "checkbox",
                      label: t("collections_sourcing_intake_messages_0_1_extraction_acknowledgement_manual_label"),
                      admin: {
                        description: t(
                          "collections_sourcing_intake_messages_0_1_extraction_acknowledgement_manual_description",
                        ),
                      },
                    },
                  ],
                },
                {
                  name: "model",
                  type: "text",
                  label: t("collections_sourcing_intake_messages_0_1_extraction_model_label"),
                  admin: {
                    readOnly: true,
                    description: t("collections_sourcing_intake_messages_0_1_extraction_model_description"),
                  },
                },
                {
                  name: "extractedAt",
                  type: "date",
                  label: t("collections_sourcing_intake_messages_0_1_extraction_extracted_at_label"),
                  admin: {
                    readOnly: true,
                    description: t("collections_sourcing_intake_messages_0_1_extraction_extracted_at_description"),
                  },
                },
              ],
            },
          ],
        },
      ],
    },
    {
      name: "classification",
      type: "select",
      label: t("collections_sourcing_intake_messages_classification_label"),
      options: [
        { value: "New RFQ", label: t("collections_sourcing_intake_messages_classification_options_new_rfq_label") },
        {
          value: "Supplier reply",
          label: t("collections_sourcing_intake_messages_classification_options_supplier_reply_label"),
        },
        {
          value: "Service request",
          label: t("collections_sourcing_intake_messages_classification_options_service_request_label"),
        },
        { value: "Duplicate", label: t("collections_sourcing_intake_messages_classification_options_duplicate_label") },
        {
          value: "Customer reply",
          label: t("collections_sourcing_intake_messages_classification_options_customer_reply_label"),
        },
        {
          value: "Not an RFQ",
          label: t("collections_sourcing_intake_messages_classification_options_not_an_rfq_label"),
        },
      ],
      admin: {
        position: "sidebar",
        description: t("collections_sourcing_intake_messages_classification_description"),
        placeholder: words(t("collections_sourcing_intake_messages_classification_placeholder")),
      },
    },
    {
      name: "status",
      type: "select",
      label: t("collections_sourcing_intake_messages_status_label"),
      required: true,
      defaultValue: "New",
      options: [
        { value: "New", label: t("collections_sourcing_intake_messages_status_options_new_label") },
        { value: "Needs review", label: t("collections_sourcing_intake_messages_status_options_needs_review_label") },
        { value: "Linked", label: t("collections_sourcing_intake_messages_status_options_linked_label") },
        { label: t("collections_sourcing_intake_messages_status_options_case_created_label"), value: "Case created" },
        { label: t("collections_sourcing_intake_messages_status_options_ignored_label"), value: "Ignored" },
      ],
      custom: tones({
        New: "info",
        "Needs review": "warning",
        Linked: "success",
        "Case created": "success",
        Ignored: "neutral",
      }),
      admin: {
        position: "sidebar",
        description: t("collections_sourcing_intake_messages_status_description"),
        placeholder: words(t("collections_sourcing_intake_messages_status_placeholder")),
      },
    },
    {
      name: "match",
      type: "group",
      label: t("collections_sourcing_intake_messages_match_label"),
      admin: {
        position: "sidebar",
        description: t("collections_sourcing_intake_messages_match_description"),
      },
      fields: [
        {
          name: "case",
          type: "relationship",
          label: t("collections_sourcing_intake_messages_match_case_label"),
          relationTo: "cases",
          admin: {
            description: t("collections_sourcing_intake_messages_match_case_description"),
            placeholder: words(t("collections_sourcing_intake_messages_match_case_placeholder")),
          },
        },
        {
          name: "supplierRfq",
          type: "relationship",
          label: t("collections_sourcing_intake_messages_match_supplier_rfq_label"),
          relationTo: "supplier-rfqs",
          admin: {
            description: t("collections_sourcing_intake_messages_match_supplier_rfq_description"),
            placeholder: words(t("collections_sourcing_intake_messages_match_supplier_rfq_placeholder")),
          },
        },
        {
          name: "reference",
          type: "text",
          label: t("collections_sourcing_intake_messages_match_reference_label"),
          admin: {
            description: t("collections_sourcing_intake_messages_match_reference_description"),
            placeholder: t("collections_sourcing_intake_messages_match_reference_placeholder"),
          },
        },
        confidenceField(t("collections_sourcing_intake_messages_match_3")),
        percentOf("match.confidencePct", t("collections_sourcing_intake_messages_match_4")),
        {
          name: "basis",
          type: "textarea",
          localized: true,
          label: t("collections_sourcing_intake_messages_match_basis_label"),
          admin: {
            description: t("collections_sourcing_intake_messages_match_basis_description"),
            placeholder: t("collections_sourcing_intake_messages_match_basis_placeholder"),
          },
        },
        {
          name: "candidates",
          type: "array",
          label: t("collections_sourcing_intake_messages_match_candidates_label"),
          admin: {
            description: t("collections_sourcing_intake_messages_match_candidates_description"),
          },
          custom: {
            about: t("collections_sourcing_intake_messages_match_candidates_custom_about"),
          },
          fields: [
            {
              name: "case",
              type: "relationship",
              label: t("collections_sourcing_intake_messages_match_candidates_case_label"),
              relationTo: "cases",
              required: true,
              admin: {
                description: t("collections_sourcing_intake_messages_match_candidates_case_description"),
                placeholder: words(t("collections_sourcing_intake_messages_match_candidates_case_placeholder")),
              },
            },
            confidenceField(t("collections_sourcing_intake_messages_match_candidates_1")),
            {
              name: "reason",
              type: "text",
              label: t("collections_sourcing_intake_messages_match_candidates_reason_label"),
              localized: true,
              admin: {
                description: t("collections_sourcing_intake_messages_match_candidates_reason_description"),
                placeholder: t("collections_sourcing_intake_messages_match_candidates_reason_placeholder"),
              },
            },
          ],
        },
        {
          name: "reviewedBy",
          type: "relationship",
          label: t("collections_sourcing_intake_messages_match_reviewed_by_label"),
          relationTo: "users",
          admin: {
            description: t("collections_sourcing_intake_messages_match_reviewed_by_description"),
            placeholder: words(t("collections_sourcing_intake_messages_match_reviewed_by_placeholder")),
          },
        },
        {
          name: "reviewedAt",
          type: "date",
          label: t("collections_sourcing_intake_messages_match_reviewed_at_label"),
          admin: { description: t("collections_sourcing_intake_messages_match_reviewed_at_description") },
        },
      ],
    },
    computed(
      {
        name: "candidates",
        type: "array",
        label: t("collections_sourcing_intake_messages_4_label"),
        admin: {
          position: "sidebar",
          description: t("collections_sourcing_intake_messages_4_description"),
          condition: (data) => Boolean(data?.match?.candidates?.length),
        },
        fields: [
          {
            name: "case",
            type: "relationship",
            label: t("collections_sourcing_intake_messages_4_case_label"),
            relationTo: "cases",
            admin: {
              description: t("collections_sourcing_intake_messages_4_case_description"),
              placeholder: words(t("collections_sourcing_intake_messages_4_case_placeholder")),
            },
          },
          {
            name: "confidence",
            type: "number",
            label: t("collections_sourcing_intake_messages_4_confidence_label"),
            admin: {
              description: t("collections_sourcing_intake_messages_4_confidence_description"),
              placeholder: t("collections_sourcing_intake_messages_4_confidence_placeholder"),
            },
          },
          {
            name: "confidencePct",
            type: "number",
            label: t("collections_sourcing_intake_messages_4_confidence_pct_label"),
            admin: {
              description: t("collections_sourcing_intake_messages_4_confidence_pct_description"),
              placeholder: t("collections_sourcing_intake_messages_4_confidence_pct_placeholder"),
            },
            custom: formats.percent(0),
          },
          {
            name: "reason",
            type: "text",
            label: t("collections_sourcing_intake_messages_4_reason_label"),
            localized: true,
            admin: {
              description: t("collections_sourcing_intake_messages_4_reason_description"),
              placeholder: t("collections_sourcing_intake_messages_4_reason_placeholder"),
            },
          },
        ],
      },
      (m) =>
        (
          ((m.match as Record<string, unknown> | undefined)?.candidates as Record<string, unknown>[] | undefined) ?? []
        ).map((c) => ({
          ...c,
          confidencePct: typeof c.confidence === "number" ? Math.round(c.confidence * 100) : undefined,
        })),
    ),
    computed(
      {
        name: "uncertain",
        type: "textarea",
        label: t("collections_sourcing_intake_messages_5_label"),
        admin: {
          position: "sidebar",
          description: t("collections_sourcing_intake_messages_5_description"),
        },
        custom: { toneWhen: [{ when: {}, tone: "warning" }] },
      },
      (m) =>
        ((m.offerDraft as { uncertain?: unknown }[] | undefined) ?? [])
          .map((d) => scalar(d.uncertain))
          .filter(Boolean)
          .join("\n"),
    ),
    {
      name: "offerDraft",
      type: "array",
      label: t("collections_sourcing_intake_messages_offer_draft_label"),
      labels: {
        singular: t("collections_sourcing_intake_messages_offer_draft_labels_singular"),
        plural: t("collections_sourcing_intake_messages_offer_draft_labels_plural"),
      },
      admin: {
        position: "sidebar",
        description: t("collections_sourcing_intake_messages_offer_draft_description"),
      },
      fields: [
        {
          type: "row",
          fields: [
            {
              name: "lineNo",
              type: "number",
              label: t("collections_sourcing_intake_messages_offer_draft_0_line_no_label"),
              required: true,
              min: 1,
              admin: {
                description: t("collections_sourcing_intake_messages_offer_draft_0_line_no_description"),
                placeholder: t("collections_sourcing_intake_messages_offer_draft_0_line_no_placeholder"),
              },
            },
            {
              name: "price",
              type: "number",
              label: t("collections_sourcing_intake_messages_offer_draft_0_price_label"),
              min: 0,
              access: { read: costVisible },
              admin: {
                description: t("collections_sourcing_intake_messages_offer_draft_0_price_description"),
                placeholder: t("collections_sourcing_intake_messages_offer_draft_0_price_placeholder"),
              },
            },
            {
              name: "currency",
              type: "select",
              label: t("collections_sourcing_intake_messages_offer_draft_0_currency_label"),
              options: CURRENCIES,
              defaultValue: "EGP",
              admin: {
                description: t("collections_sourcing_intake_messages_offer_draft_0_currency_description"),
                placeholder: words(t("collections_sourcing_intake_messages_offer_draft_0_currency_placeholder")),
              },
            },
          ],
        },
        {
          type: "row",
          fields: [
            {
              name: "packs",
              type: "number",
              label: t("collections_sourcing_intake_messages_offer_draft_1_packs_label"),
              min: 0,
              admin: {
                description: t("collections_sourcing_intake_messages_offer_draft_1_packs_description"),
                placeholder: t("collections_sourcing_intake_messages_offer_draft_1_packs_placeholder"),
              },
            },
            {
              name: "packSize",
              type: "number",
              label: t("collections_sourcing_intake_messages_offer_draft_1_pack_size_label"),
              min: 0,
              admin: {
                description: t("collections_sourcing_intake_messages_offer_draft_1_pack_size_description"),
                placeholder: t("collections_sourcing_intake_messages_offer_draft_1_pack_size_placeholder"),
              },
            },
            {
              name: "packLabel",
              type: "text",
              label: t("collections_sourcing_intake_messages_offer_draft_1_pack_label_label"),
              admin: {
                description: t("collections_sourcing_intake_messages_offer_draft_1_pack_label_description"),
                placeholder: t("collections_sourcing_intake_messages_offer_draft_1_pack_label_placeholder"),
              },
            },
            {
              name: "leadDays",
              type: "number",
              label: t("collections_sourcing_intake_messages_offer_draft_1_lead_days_label"),
              min: 0,
              admin: {
                description: t("collections_sourcing_intake_messages_offer_draft_1_lead_days_description"),
                placeholder: t("collections_sourcing_intake_messages_offer_draft_1_lead_days_placeholder"),
              },
            },
            {
              name: "validDays",
              type: "number",
              label: t("collections_sourcing_intake_messages_offer_draft_1_valid_days_label"),
              min: 0,
              admin: {
                description: t("collections_sourcing_intake_messages_offer_draft_1_valid_days_description"),
                placeholder: t("collections_sourcing_intake_messages_offer_draft_1_valid_days_placeholder"),
              },
            },
          ],
        },
        {
          name: "offeredDescription",
          type: "text",
          label: t("collections_sourcing_intake_messages_offer_draft_offered_description_label"),
          admin: {
            description: t("collections_sourcing_intake_messages_offer_draft_offered_description_description"),
            placeholder: t("collections_sourcing_intake_messages_offer_draft_offered_description_placeholder"),
          },
        },
        {
          name: "uncertain",
          type: "text",
          label: t("collections_sourcing_intake_messages_offer_draft_uncertain_label"),
          admin: {
            description: t("collections_sourcing_intake_messages_offer_draft_uncertain_description"),
            placeholder: t("collections_sourcing_intake_messages_offer_draft_uncertain_placeholder"),
          },
        },
        confidenceField(t("collections_sourcing_intake_messages_offer_draft_4")),
      ],
    },
    {
      name: "source",
      type: "select",
      label: t("collections_sourcing_intake_messages_source_label"),
      defaultValue: "Live",
      options: [
        { value: "Live", label: t("collections_sourcing_intake_messages_source_options_live_label") },
        {
          value: "History import",
          label: t("collections_sourcing_intake_messages_source_options_history_import_label"),
        },
      ],
      admin: {
        position: "sidebar",
        description: t("collections_sourcing_intake_messages_source_description"),
        placeholder: words(t("collections_sourcing_intake_messages_source_placeholder")),
      },
    },
    {
      name: "history",
      type: "group",
      label: t("collections_sourcing_intake_messages_history_label"),
      admin: {
        position: "sidebar",
        description: t("collections_sourcing_intake_messages_history_description"),
        condition: (data) => data?.source === "History import",
      },
      fields: [
        {
          name: "kind",
          type: "select",
          label: t("collections_sourcing_intake_messages_history_kind_label"),
          options: [
            { value: "Customer", label: t("collections_sourcing_intake_messages_history_kind_options_customer_label") },
            { value: "Vessel", label: t("collections_sourcing_intake_messages_history_kind_options_vessel_label") },
            { value: "Supplier", label: t("collections_sourcing_intake_messages_history_kind_options_supplier_label") },
            { value: "Price", label: t("collections_sourcing_intake_messages_history_kind_options_price_label") },
            {
              value: "Confidential",
              label: t("collections_sourcing_intake_messages_history_kind_options_confidential_label"),
            },
          ],
          admin: {
            description: t("collections_sourcing_intake_messages_history_kind_description"),
            placeholder: words(t("collections_sourcing_intake_messages_history_kind_placeholder")),
          },
          custom: tones({
            Customer: "neutral",
            Vessel: "info",
            Supplier: "info",
            Price: "warning",
            Confidential: "error",
          }),
        },
        {
          name: "question",
          type: "text",
          label: t("collections_sourcing_intake_messages_history_question_label"),
          localized: true,
          admin: {
            description: t("collections_sourcing_intake_messages_history_question_description"),
            placeholder: t("collections_sourcing_intake_messages_history_question_placeholder"),
          },
        },
        {
          name: "proposal",
          type: "text",
          label: t("collections_sourcing_intake_messages_history_proposal_label"),
          localized: true,
          admin: {
            description: t("collections_sourcing_intake_messages_history_proposal_description"),
            placeholder: t("collections_sourcing_intake_messages_history_proposal_placeholder"),
          },
        },
        confidenceField(t("collections_sourcing_intake_messages_history_3")),
        percentOf(),
        {
          name: "decision",
          type: "select",
          label: t("collections_sourcing_intake_messages_history_decision_label"),
          options: [
            {
              value: "Confirmed",
              label: t("collections_sourcing_intake_messages_history_decision_options_confirmed_label"),
            },
            {
              value: "Rejected",
              label: t("collections_sourcing_intake_messages_history_decision_options_rejected_label"),
            },
          ],
          admin: {
            description: t("collections_sourcing_intake_messages_history_decision_description"),
            placeholder: words(t("collections_sourcing_intake_messages_history_decision_placeholder")),
          },
          custom: tones({ Confirmed: "success", Rejected: "neutral" }),
        },
        {
          name: "locked",
          type: "checkbox",
          label: t("collections_sourcing_intake_messages_history_locked_label"),
          virtual: true,
          admin: {
            readOnly: true,
            description: t("collections_sourcing_intake_messages_history_locked_description"),
          },
          hooks: { afterRead: [({ req }: { req: PayloadRequest }) => historyApproved(req)] },
        },
      ],
    },
    computed(
      {
        name: "via",
        type: "text",
        label: t("collections_sourcing_intake_messages_9_label"),
        admin: { position: "sidebar", description: t("collections_sourcing_intake_messages_9_description") },
      },
      (m, req) => {
        const mailbox = scalar(m.mailbox);
        if (m.channel === "Email") return mailbox.startsWith("Gmail") ? mailbox : `Outlook · ${mailbox || "sales@"}`;
        if (m.channel === "Website form") return inLanguage(req, t("collections_sourcing_intake_messages_9"));
        return inLanguage(req, CHANNEL_WORDS[scalar(m.channel)] ?? { en: scalar(m.channel), ar: scalar(m.channel) });
      },
    ),
    computed(
      {
        name: "fileCount",
        type: "text",
        label: t("collections_sourcing_intake_messages_10_label"),
        admin: {
          position: "sidebar",
          description: t("collections_sourcing_intake_messages_10_description"),
        },
      },
      (m, req) => {
        const n = ((m.files as unknown[] | undefined) ?? []).length;
        const ar = n === 1 ? "ملف واحد" : n === 2 ? "ملفان" : n <= 10 ? `${n} ملفات` : `${n} ملفًا`;
        return n ? inLanguage(req, { en: `${n} file${n === 1 ? "" : "s"}`, ar }) : "";
      },
    ),
    {
      name: "urgency",
      type: "number",
      label: t("collections_sourcing_intake_messages_urgency_label"),
      min: 1,
      max: 5,
      admin: {
        position: "sidebar",
        readOnly: true,
        description: t("collections_sourcing_intake_messages_urgency_description"),
      },
    },
    computed(
      {
        name: "urgencyTag",
        type: "text",
        label: t("collections_sourcing_intake_messages_12_label"),
        admin: { hidden: true },
        custom: { toneWhen: [{ when: { urgency: { greater_than_equal: 4 } }, tone: "warning" }] },
      },
      (m, req) =>
        Number(m.urgency) >= 3
          ? inLanguage(req, t("collections_sourcing_intake_messages", { urgency: Number(m.urgency) }))
          : "",
    ),
    {
      name: "createdCase",
      type: "relationship",
      label: t("collections_sourcing_intake_messages_created_case_label"),
      relationTo: "cases",
      admin: {
        position: "sidebar",
        readOnly: true,
        description: t("collections_sourcing_intake_messages_created_case_description"),
      },
    },
    {
      name: "acknowledgedAt",
      type: "date",
      label: t("collections_sourcing_intake_messages_acknowledged_at_label"),
      admin: {
        position: "sidebar",
        readOnly: true,
        description: t("collections_sourcing_intake_messages_acknowledged_at_description"),
      },
    },
  ],
};

export const SupplierRfqs: CollectionConfig = {
  slug: "supplier-rfqs",
  labels: {
    singular: t("collections_sourcing_supplier_rfqs_labels_singular"),
    plural: t("collections_sourcing_supplier_rfqs_labels_plural"),
  },
  custom: {
    actions: [
      {
        label: words(t("collections_sourcing_supplier_rfqs_custom_actions_0_label")),
        roles: SOURCING_ROLES,
        when: {
          status: { in: OPEN_RFQ_STATUSES },
          or: [{ reminders: { less_than: 1 } }, { reminders: { exists: false } }],
        },
        call: { path: "/sourcing/rfqs/$row.id/remind" },
        confirm: {
          heading: words(t("collections_sourcing_supplier_rfqs_custom_actions_0_confirm_heading")),
          text: words(t("collections_sourcing_supplier_rfqs_custom_actions_0_confirm_text")),
          label: words(t("collections_sourcing_supplier_rfqs_custom_actions_0_confirm_label")),
        },
        done: words(t("collections_sourcing_supplier_rfqs_custom_actions_0_done")),
      },
      {
        label: words(t("collections_sourcing_supplier_rfqs_custom_actions_1_label")),
        roles: SOURCING_ROLES,
        when: {
          status: { in: OPEN_RFQ_STATUSES },
          reminders: { greater_than_equal: 1 },
          or: [{ escalated: { not_equals: true } }, { reminders: { less_than: REMINDERS } }],
        },
        call: { path: "/sourcing/rfqs/$row.id/remind" },
        done: words(t("collections_sourcing_supplier_rfqs_custom_actions_1_done")),
      },
    ],
  } satisfies CollectionSettings,
  admin: {
    useAsTitle: "reference",
    defaultColumns: ["reference", "case", "supplier", "status", "dueAt", "reminders"],
    group: t("collections_sourcing_supplier_rfqs_group"),
  },
  defaultSort: "dueAt",
  access: deskAccess,
  hooks: {
    beforeValidate: [
      async ({ data, operation, req }) => {
        if (operation !== "create" || !data || data.reference || !data.case) return data;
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
          collection: "supplier-rfqs" as never,
          where: { case: { equals: idOf(data.case) } },
        });
        const n = String(c.caseId ?? "").replace(/\D/g, "");
        return { ...data, reference: `GS-SRFQ-${n}-${String.fromCharCode(65 + totalDocs)}` };
      },
    ],
    beforeChange: [
      ({ data }) => {
        if (["Replied", "Revised offer received", "Declined"].includes(String(data.status))) data.nextReminderAt = null;
        return data;
      },
    ],
    afterChange: [
      async ({ doc, previousDoc, req }) => {
        if (!req.context?.seed && previousDoc?.status !== doc.status)
          await logActivity(req, {
            case: idOf(doc.case),
            text: {
              en: `${doc.reference}: ${previousDoc?.status ?? "—"} → ${doc.status}.`,
              ar: `${doc.reference}: ${RFQ_STATUS_AR[previousDoc?.status] ?? previousDoc?.status ?? "—"} ← ${RFQ_STATUS_AR[doc.status] ?? doc.status}.`,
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
          name: "reference",
          type: "text",
          label: t("collections_sourcing_supplier_rfqs_0_reference_label"),
          unique: true,
          admin: {
            readOnly: true,
            description: t("collections_sourcing_supplier_rfqs_0_reference_description"),
          },
        },
        caseRef(true, {
          hint: t("collections_sourcing_supplier_rfqs_0_1_hint"),
        }),
        {
          name: "supplier",
          type: "relationship",
          label: t("collections_sourcing_supplier_rfqs_0_supplier_label"),
          relationTo: "suppliers",
          required: true,
          admin: {
            description: t("collections_sourcing_supplier_rfqs_0_supplier_description"),
            placeholder: words(t("collections_sourcing_supplier_rfqs_0_supplier_placeholder")),
          },
        },
      ],
    },
    {
      name: "lineNos",
      type: "number",
      hasMany: true,
      label: t("collections_sourcing_supplier_rfqs_line_nos_label"),
      required: true,
      admin: {
        description: t("collections_sourcing_supplier_rfqs_line_nos_description"),
        placeholder: t("collections_sourcing_supplier_rfqs_line_nos_placeholder"),
      },
    },
    {
      type: "row",
      fields: [
        {
          name: "sentAt",
          type: "date",
          label: t("collections_sourcing_supplier_rfqs_2_sent_at_label"),
          admin: {
            description: t("collections_sourcing_supplier_rfqs_2_sent_at_description"),
            date: { pickerAppearance: "dayAndTime" },
          },
        },
        {
          name: "dueAt",
          type: "date",
          label: t("collections_sourcing_supplier_rfqs_2_due_at_label"),
          required: true,
          admin: {
            description: t("collections_sourcing_supplier_rfqs_2_due_at_description"),
            date: { pickerAppearance: "dayAndTime" },
          },
        },
      ],
    },
    {
      type: "row",
      fields: [
        {
          name: "reminders",
          type: "number",
          label: t("collections_sourcing_supplier_rfqs_3_reminders_label"),
          min: 0,
          defaultValue: 0,
          admin: {
            description: t("collections_sourcing_supplier_rfqs_3_reminders_description"),
            placeholder: t("collections_sourcing_supplier_rfqs_3_reminders_placeholder"),
          },
          custom: {
            about: t("collections_sourcing_supplier_rfqs_3_reminders_custom_about"),
          },
        },
        {
          name: "nextReminderAt",
          type: "date",
          label: t("collections_sourcing_supplier_rfqs_3_next_reminder_at_label"),
          admin: { description: t("collections_sourcing_supplier_rfqs_3_next_reminder_at_description") },
        },
        {
          name: "escalated",
          type: "checkbox",
          label: t("collections_sourcing_supplier_rfqs_3_escalated_label"),
          defaultValue: false,
          admin: {
            description: t("collections_sourcing_supplier_rfqs_3_escalated_description"),
          },
        },
        computed(
          {
            name: "reminderState",
            type: "text",
            label: t("collections_sourcing_supplier_rfqs_3_3_label"),
            admin: { description: t("collections_sourcing_supplier_rfqs_3_3_description") },
          },
          reminderState,
        ),
      ],
    },
    {
      name: "lastEvent",
      type: "text",
      localized: true,
      label: t("collections_sourcing_supplier_rfqs_last_event_label"),
      admin: {
        description: t("collections_sourcing_supplier_rfqs_last_event_description"),
        placeholder: t("collections_sourcing_supplier_rfqs_last_event_placeholder"),
      },
    },
    {
      type: "row",
      fields: [
        {
          name: "mode",
          type: "select",
          label: t("collections_sourcing_supplier_rfqs_5_mode_label"),
          options: [
            {
              value: "Split by category",
              label: t("collections_sourcing_supplier_rfqs_5_mode_options_split_by_category_label"),
            },
            { value: "Full list", label: t("collections_sourcing_supplier_rfqs_5_mode_options_full_list_label") },
          ],
          defaultValue: "Split by category",
          admin: {
            description: t("collections_sourcing_supplier_rfqs_5_mode_description"),
            placeholder: words(t("collections_sourcing_supplier_rfqs_5_mode_placeholder")),
          },
        },
        {
          name: "category",
          type: "text",
          label: t("collections_sourcing_supplier_rfqs_5_category_label"),
          admin: {
            description: t("collections_sourcing_supplier_rfqs_5_category_description"),
            placeholder: t("collections_sourcing_supplier_rfqs_5_category_placeholder"),
          },
        },
      ],
    },
    {
      name: "supplierQuestion",
      type: "textarea",
      label: t("collections_sourcing_supplier_rfqs_supplier_question_label"),
      localized: true,
      admin: {
        description: t("collections_sourcing_supplier_rfqs_supplier_question_description"),
        placeholder: t("collections_sourcing_supplier_rfqs_supplier_question_placeholder"),
        condition: (_, s) => s?.status === "Clarification needed",
      },
    },
    {
      name: "anonymised",
      type: "checkbox",
      label: t("collections_sourcing_supplier_rfqs_anonymised_label"),
      defaultValue: true,
      admin: {
        description: t("collections_sourcing_supplier_rfqs_anonymised_description"),
      },
      validate: field(fields.clientHidden),
    },
    {
      name: "status",
      type: "select",
      label: t("collections_sourcing_supplier_rfqs_status_label"),
      required: true,
      defaultValue: "Draft",
      options: SUPPLIER_RFQ_STATUS_OPTIONS,
      custom: tones({
        Draft: "neutral",
        Sent: "info",
        "Awaiting reply": "warning",
        "Partial reply": "warning",
        "Clarification needed": "warning",
        Escalated: "error",
        Replied: "success",
        "Revised offer received": "success",
        Declined: "neutral",
        "No response": "error",
      }),
      admin: {
        position: "sidebar",
        description: t("collections_sourcing_supplier_rfqs_status_description"),
        placeholder: words(t("collections_sourcing_supplier_rfqs_status_placeholder")),
      },
    },
    {
      name: "sentBy",
      type: "relationship",
      label: t("collections_sourcing_supplier_rfqs_sent_by_label"),
      relationTo: "users",
      admin: {
        position: "sidebar",
        description: t("collections_sourcing_supplier_rfqs_sent_by_description"),
        placeholder: words(t("collections_sourcing_supplier_rfqs_sent_by_placeholder")),
      },
    },
  ],
};

export const Offers: CollectionConfig = {
  slug: "offers",
  labels: {
    singular: t("collections_sourcing_offers_labels_singular"),
    plural: t("collections_sourcing_offers_labels_plural"),
  },
  admin: {
    useAsTitle: "label",
    defaultColumns: ["label", "case", "lineNo", "supplier", "price", "currency", "leadDays", "compliance"],
    group: t("collections_sourcing_offers_group"),
  },
  access: { ...deskAccess, read: ({ req }) => Boolean(req.user) },
  hooks: {
    beforeChange: [
      async ({ data, req, operation }) => {
        const sup = data.supplier
          ? ((await req.payload
              .findByID({ collection: "suppliers", id: String(idOf(data.supplier)), depth: 0 })
              .catch(() => null)) as { name?: string } | null)
          : null;
        data.label = `L${data.lineNo ?? "?"} · ${sup?.name ?? "Supplier"} v${data.version ?? 1}`;
        if (operation === "create" && data.supersedes) {
          await req.payload.update({
            collection: "offers" as never,
            id: String(idOf(data.supersedes)),
            data: { superseded: true } as never,
            req,
          });
        }
        return data;
      },
    ],
    afterChange: [
      async ({ doc, operation, req }) => {
        if (operation !== "create" || req.context?.seed || doc.source === "Own stock") return doc;
        await req.payload
          .create({
            collection: "supplier-prices" as never,
            data: {
              supplier: idOf(doc.supplier),
              product: idOf(doc.product),
              description: doc.offeredDescription,
              price: doc.price,
              currency: doc.currency,
              per: doc.packLabel ?? "EA",
              quotedAt: new Date().toISOString(),
              validUntil: doc.validUntil,
              source:
                doc.source === "Agency pricelist"
                  ? "Agency pricelist"
                  : doc.source === "WhatsApp / phone"
                    ? "WhatsApp / phone"
                    : "Case offer",
              case: idOf(doc.case),
            } as never,
            req,
          })
          .catch(() => undefined);
        return doc;
      },
    ],
  },
  fields: [
    { name: "label", type: "text", label: t("collections_sourcing_offers_label_label"), admin: { hidden: true } },
    {
      type: "row",
      fields: [
        caseRef(true, { hint: t("collections_sourcing_offers_1_0_hint") }),
        {
          name: "lineNo",
          type: "number",
          required: true,
          min: 1,
          label: t("collections_sourcing_offers_1_line_no_label"),
          admin: {
            description: t("collections_sourcing_offers_1_line_no_description"),
            placeholder: t("collections_sourcing_offers_1_line_no_placeholder"),
          },
        },
        {
          name: "supplierRfq",
          type: "relationship",
          label: t("collections_sourcing_offers_1_supplier_rfq_label"),
          relationTo: "supplier-rfqs",
          admin: {
            description: t("collections_sourcing_offers_1_supplier_rfq_description"),
            placeholder: words(t("collections_sourcing_offers_1_supplier_rfq_placeholder")),
          },
        },
      ],
    },
    {
      type: "row",
      fields: [
        {
          name: "supplier",
          type: "relationship",
          label: t("collections_sourcing_offers_2_supplier_label"),
          relationTo: "suppliers",
          required: true,
          admin: {
            description: t("collections_sourcing_offers_2_supplier_description"),
            placeholder: words(t("collections_sourcing_offers_2_supplier_placeholder")),
          },
        },
        {
          name: "product",
          type: "relationship",
          label: t("collections_sourcing_offers_2_product_label"),
          relationTo: "products",
          admin: {
            description: t("collections_sourcing_offers_2_product_description"),
            placeholder: words(t("collections_sourcing_offers_2_product_placeholder")),
          },
        },
        {
          name: "version",
          type: "number",
          label: t("collections_sourcing_offers_2_version_label"),
          min: 1,
          defaultValue: 1,
          admin: {
            description: t("collections_sourcing_offers_2_version_description"),
            placeholder: t("collections_sourcing_offers_2_version_placeholder"),
          },
        },
        {
          name: "supersedes",
          type: "relationship",
          label: t("collections_sourcing_offers_2_supersedes_label"),
          relationTo: "offers",
          admin: {
            description: t("collections_sourcing_offers_2_supersedes_description"),
            placeholder: words(t("collections_sourcing_offers_2_supersedes_placeholder")),
          },
          custom: {
            about: t("collections_sourcing_offers_2_supersedes_custom_about"),
          },
        },
      ],
    },
    {
      name: "offeredDescription",
      type: "text",
      label: t("collections_sourcing_offers_offered_description_label"),
      admin: {
        description: t("collections_sourcing_offers_offered_description_description"),
        placeholder: t("collections_sourcing_offers_offered_description_placeholder"),
      },
    },
    {
      type: "row",
      fields: [
        {
          name: "price",
          type: "number",
          required: true,
          min: 0,
          label: t("collections_sourcing_offers_4_price_label"),
          access: { read: costVisible },
          admin: {
            description: t("collections_sourcing_offers_4_price_description"),
            placeholder: t("collections_sourcing_offers_4_price_placeholder"),
          },
        },
        {
          name: "currency",
          type: "select",
          label: t("collections_sourcing_offers_4_currency_label"),
          options: CURRENCIES,
          required: true,
          defaultValue: "EGP",
          admin: {
            description: t("collections_sourcing_offers_4_currency_description"),
            placeholder: words(t("collections_sourcing_offers_4_currency_placeholder")),
          },
        },
        {
          name: "discountPct",
          type: "number",
          label: t("collections_sourcing_offers_4_discount_pct_label"),
          min: 0,
          max: 100,
          admin: {
            description: t("collections_sourcing_offers_4_discount_pct_description"),
            placeholder: t("collections_sourcing_offers_4_discount_pct_placeholder"),
          },
        },
      ],
    },
    {
      type: "row",
      fields: [
        {
          name: "packs",
          type: "number",
          required: true,
          min: 0,
          label: t("collections_sourcing_offers_5_packs_label"),
          admin: {
            description: t("collections_sourcing_offers_5_packs_description"),
            placeholder: t("collections_sourcing_offers_5_packs_placeholder"),
          },
        },
        {
          name: "packSize",
          type: "number",
          min: 0,
          defaultValue: 1,
          label: t("collections_sourcing_offers_5_pack_size_label"),
          admin: {
            description: t("collections_sourcing_offers_5_pack_size_description"),
            placeholder: t("collections_sourcing_offers_5_pack_size_placeholder"),
          },
        },
        {
          name: "packLabel",
          type: "text",
          label: t("collections_sourcing_offers_5_pack_label_label"),
          admin: {
            description: t("collections_sourcing_offers_5_pack_label_description"),
            placeholder: t("collections_sourcing_offers_5_pack_label_placeholder"),
          },
        },
      ],
    },
    {
      type: "row",
      fields: [
        {
          name: "leadDays",
          type: "number",
          min: 0,
          required: true,
          label: t("collections_sourcing_offers_6_lead_days_label"),
          admin: {
            description: t("collections_sourcing_offers_6_lead_days_description"),
            placeholder: t("collections_sourcing_offers_6_lead_days_placeholder"),
          },
        },
        {
          name: "validUntil",
          type: "date",
          label: t("collections_sourcing_offers_6_valid_until_label"),
          admin: { description: t("collections_sourcing_offers_6_valid_until_description") },
        },
        {
          name: "expiry",
          type: "text",
          label: t("collections_sourcing_offers_6_expiry_label"),
          admin: {
            description: t("collections_sourcing_offers_6_expiry_description"),
            placeholder: t("collections_sourcing_offers_6_expiry_placeholder"),
          },
        },
      ],
    },
    {
      type: "row",
      fields: [
        {
          name: "paymentTerms",
          type: "text",
          label: t("collections_sourcing_offers_7_payment_terms_label"),
          admin: {
            description: t("collections_sourcing_offers_7_payment_terms_description"),
            placeholder: t("collections_sourcing_offers_7_payment_terms_placeholder"),
          },
        },
        {
          name: "deliveryBasis",
          type: "text",
          label: t("collections_sourcing_offers_7_delivery_basis_label"),
          admin: {
            description: t("collections_sourcing_offers_7_delivery_basis_description"),
            placeholder: t("collections_sourcing_offers_7_delivery_basis_placeholder"),
          },
        },
        {
          name: "freightEGP",
          type: "number",
          min: 0,
          label: t("collections_sourcing_offers_7_freight_egp_label"),
          admin: {
            description: t("collections_sourcing_offers_7_freight_egp_description"),
            placeholder: t("collections_sourcing_offers_7_freight_egp_placeholder"),
          },
        },
      ],
    },
    {
      name: "deviations",
      type: "array",
      label: t("collections_sourcing_offers_deviations_label"),
      labels: {
        singular: t("collections_sourcing_offers_deviations_labels_singular"),
        plural: t("collections_sourcing_offers_deviations_labels_plural"),
      },
      admin: {
        description: t("collections_sourcing_offers_deviations_description"),
      },
      custom: {
        about: t("collections_sourcing_offers_deviations_custom_about"),
      },
      fields: [
        {
          type: "row",
          fields: [
            {
              name: "type",
              type: "select",
              label: t("collections_sourcing_offers_deviations_0_type_label"),
              required: true,
              options: [
                {
                  value: "Wrong brand / part",
                  label: t("collections_sourcing_offers_deviations_0_type_options_wrong_brand_part_label"),
                },
                {
                  value: "Missing item",
                  label: t("collections_sourcing_offers_deviations_0_type_options_missing_item_label"),
                },
                {
                  value: "Quantity shortfall",
                  label: t("collections_sourcing_offers_deviations_0_type_options_quantity_shortfall_label"),
                },
                {
                  value: "Specification",
                  label: t("collections_sourcing_offers_deviations_0_type_options_specification_label"),
                },
                { value: "Unit", label: t("collections_sourcing_offers_deviations_0_type_options_unit_label") },
                {
                  value: "Pack size",
                  label: t("collections_sourcing_offers_deviations_0_type_options_pack_size_label"),
                },
                {
                  value: "Expired validity",
                  label: t("collections_sourcing_offers_deviations_0_type_options_expired_validity_label"),
                },
                {
                  value: "Lead time vs ETA",
                  label: t("collections_sourcing_offers_deviations_0_type_options_lead_time_vs_eta_label"),
                },
                {
                  value: "Shelf life",
                  label: t("collections_sourcing_offers_deviations_0_type_options_shelf_life_label"),
                },
              ],
              admin: {
                description: t("collections_sourcing_offers_deviations_0_type_description"),
                placeholder: words(t("collections_sourcing_offers_deviations_0_type_placeholder")),
              },
            },
            {
              name: "severity",
              type: "select",
              label: t("collections_sourcing_offers_deviations_0_severity_label"),
              options: [
                {
                  value: "Blocks use",
                  label: t("collections_sourcing_offers_deviations_0_severity_options_blocks_use_label"),
                },
                {
                  value: "Needs customer acceptance",
                  label: t("collections_sourcing_offers_deviations_0_severity_options_needs_customer_acceptance_label"),
                },
                {
                  value: "Warning",
                  label: t("collections_sourcing_offers_deviations_0_severity_options_warning_label"),
                },
              ],
              defaultValue: "Warning",
              admin: {
                description: t("collections_sourcing_offers_deviations_0_severity_description"),
                placeholder: words(t("collections_sourcing_offers_deviations_0_severity_placeholder")),
              },
            },
          ],
        },
        {
          name: "detail",
          type: "text",
          label: t("collections_sourcing_offers_deviations_detail_label"),
          localized: true,
          admin: {
            description: t("collections_sourcing_offers_deviations_detail_description"),
            placeholder: t("collections_sourcing_offers_deviations_detail_placeholder"),
          },
        },
        {
          name: "detectedBy",
          type: "select",
          label: t("collections_sourcing_offers_deviations_detected_by_label"),
          options: [
            { value: "Rules", label: t("collections_sourcing_offers_deviations_detected_by_options_rules_label") },
            { value: "AI", label: t("collections_sourcing_offers_deviations_detected_by_options_ai_label") },
            { value: "Person", label: t("collections_sourcing_offers_deviations_detected_by_options_person_label") },
          ],
          defaultValue: "Rules",
          admin: {
            description: t("collections_sourcing_offers_deviations_detected_by_description"),
            placeholder: words(t("collections_sourcing_offers_deviations_detected_by_placeholder")),
          },
        },
      ],
    },
    evidence("evidence", t("collections_sourcing_offers_9")),
    {
      name: "source",
      type: "select",
      label: t("collections_sourcing_offers_source_label"),
      required: true,
      defaultValue: "Email",
      options: [
        { value: "Email", label: t("collections_sourcing_offers_source_options_email_label") },
        { value: "WhatsApp / phone", label: t("collections_sourcing_offers_source_options_whats_app_phone_label") },
        { value: "Supplier portal", label: t("collections_sourcing_offers_source_options_supplier_portal_label") },
        { value: "Agency pricelist", label: t("collections_sourcing_offers_source_options_agency_pricelist_label") },
        { value: "Own stock", label: t("collections_sourcing_offers_source_options_own_stock_label") },
      ],
      admin: {
        position: "sidebar",
        description: t("collections_sourcing_offers_source_description"),
        placeholder: words(t("collections_sourcing_offers_source_placeholder")),
      },
    },
    {
      name: "compliance",
      type: "select",
      label: t("collections_sourcing_offers_compliance_label"),
      defaultValue: "Pending",
      options: [
        { value: "Pending", label: t("collections_sourcing_offers_compliance_options_pending_label") },
        { value: "Confirmed", label: t("collections_sourcing_offers_compliance_options_confirmed_label") },
        { value: "Rejected", label: t("collections_sourcing_offers_compliance_options_rejected_label") },
        {
          value: "Awaiting corrected offer",
          label: t("collections_sourcing_offers_compliance_options_awaiting_corrected_offer_label"),
        },
      ],
      admin: {
        position: "sidebar",
        description: t("collections_sourcing_offers_compliance_description"),
        placeholder: words(t("collections_sourcing_offers_compliance_placeholder")),
      },
      custom: {
        about: t("collections_sourcing_offers_compliance_custom_about"),
      },
    },
    {
      name: "superseded",
      type: "checkbox",
      label: t("collections_sourcing_offers_superseded_label"),
      defaultValue: false,
      admin: {
        position: "sidebar",
        readOnly: true,
        description: t("collections_sourcing_offers_superseded_description"),
      },
    },
    {
      name: "enteredBy",
      type: "relationship",
      label: t("collections_sourcing_offers_entered_by_label"),
      relationTo: "users",
      admin: {
        position: "sidebar",
        description: t("collections_sourcing_offers_entered_by_description"),
        placeholder: words(t("collections_sourcing_offers_entered_by_placeholder")),
      },
      defaultValue: ({ user }: { user?: { id?: string } }) => user?.id,
    },
  ],
};
