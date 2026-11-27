import { t } from "../i18n/index.ts";
import { field } from "saastemlycrm-design-system/payload";
import * as fields from "../../validators/fields.ts";
import type { CollectionConfig, PayloadRequest } from "payload";
import { formats, tones } from "saastemlycrm-design-system/contracts";
import {
  CONTACT_RULE_OPTIONS,
  CURRENCIES,
  PORT_OPTIONS,
  STORES,
  STORE_OPTIONS,
  choices,
  computed,
  inLanguage,
  deskAccess,
  idOf,
  isManagement,
  logActivity,
  OUTSTANDING_RFQ_STATUSES,
  words,
} from "./shared.ts";

async function openRfqs(req: PayloadRequest): Promise<Record<string, unknown>[]> {
  const ctx = (req.context ??= {}) as { openRfqs?: Promise<Record<string, unknown>[]> };
  ctx.openRfqs ??= req.payload
    .find({
      collection: "supplier-rfqs",
      where: { status: { in: OUTSTANDING_RFQ_STATUSES } },
      limit: 0,
      depth: 0,
      pagination: false,
    } as never)
    .then((r) => r.docs as unknown as Record<string, unknown>[])
    .catch(() => []);
  return ctx.openRfqs;
}

export const CATEGORIES = [
  "Chemicals",
  "Deck & engine stores",
  "Deck stores",
  "Engine spares",
  "Paints",
  "Safety & PPE",
  "Welding",
  "Adhesives",
  "Lubricants",
  ...STORES.filter((s) => s !== "Deck stores"),
];
const CATEGORY_OPTIONS = [
  ...choices(CATEGORIES.slice(0, 9), {
    Chemicals: "الكيماويات",
    "Deck & engine stores": "مستلزمات السطح والمحركات",
    "Deck stores": "مستلزمات سطح السفينة",
    "Engine spares": "قطع غيار المحركات",
    Paints: "الدهانات",
    "Safety & PPE": "السلامة ومعدات الوقاية",
    Welding: "اللحام",
    Adhesives: "المواد اللاصقة",
    Lubricants: "مواد التشحيم",
  }),
  ...STORE_OPTIONS.filter((o) => o.value !== "Deck stores"),
];

const contactsField = {
  name: "contacts",
  type: "array" as const,
  label: t("collections_directory_contacts_field_label"),
  labels: {
    singular: t("collections_directory_contacts_field_labels_singular"),
    plural: t("collections_directory_contacts_field_labels_plural"),
  },
  admin: {
    description: t("collections_directory_contacts_field_description"),
  },
  fields: [
    {
      type: "row" as const,
      fields: [
        {
          name: "name",
          type: "text" as const,
          label: t("collections_directory_contacts_field_0_name_label"),
          required: true,
          admin: {
            description: t("collections_directory_contacts_field_0_name_description"),
            placeholder: t("collections_directory_contacts_field_0_name_placeholder"),
          },
        },
        {
          name: "role",
          type: "text" as const,
          label: t("collections_directory_contacts_field_0_role_label"),
          admin: {
            description: t("collections_directory_contacts_field_0_role_description"),
            placeholder: t("collections_directory_contacts_field_0_role_placeholder"),
          },
        },
      ],
    },
    {
      type: "row" as const,
      fields: [
        {
          name: "email",
          type: "email" as const,
          label: t("collections_directory_contacts_field_1_email_label"),
          admin: {
            description: t("collections_directory_contacts_field_1_email_description"),
            placeholder: t("collections_directory_contacts_field_1_email_placeholder"),
          },
        },
        {
          name: "phone",
          type: "text" as const,
          label: t("collections_directory_contacts_field_1_phone_label"),
          admin: {
            description: t("collections_directory_contacts_field_1_phone_description"),
            placeholder: t("collections_directory_contacts_field_1_phone_placeholder"),
          },
        },
        {
          name: "preferredChannel",
          type: "select" as const,
          label: t("collections_directory_contacts_field_1_preferred_channel_label"),
          options: [
            {
              value: "Email",
              label: t("collections_directory_contacts_field_1_preferred_channel_options_email_label"),
            },
            {
              value: "Phone",
              label: t("collections_directory_contacts_field_1_preferred_channel_options_phone_label"),
            },
            {
              value: "WhatsApp",
              label: t("collections_directory_contacts_field_1_preferred_channel_options_whats_app_label"),
            },
          ],
          defaultValue: "Email",
          admin: {
            description: t("collections_directory_contacts_field_1_preferred_channel_description"),
            placeholder: words(t("collections_directory_contacts_field_1_preferred_channel_placeholder")),
          },
        },
      ],
    },
  ],
};

const CONTACT_NOTE: Record<string, { en: string; ar: string }> = {
  allowed: t("collections_directory_contact_note_allowed"),
  "one-follow-up": t("collections_directory_contact_note_one_follow_up"),
  "do-not-chase": t("collections_directory_contact_note_do_not_chase"),
};

export const Customers: CollectionConfig = {
  slug: "customers",
  labels: {
    singular: t("collections_directory_customers_labels_singular"),
    plural: t("collections_directory_customers_labels_plural"),
  },
  admin: {
    useAsTitle: "name",
    defaultColumns: ["name", "type", "country", "contactRule", "doNotChase"],
    group: t("collections_directory_customers_group"),
  },
  access: deskAccess,
  hooks: {
    beforeChange: [
      ({ data }) => {
        if (data.contactRule) data.doNotChase = data.contactRule === "do-not-chase";
        else if (data.doNotChase) data.contactRule = "do-not-chase";
        return data;
      },
    ],
  },
  fields: [
    {
      type: "tabs",
      tabs: [
        {
          label: t("collections_directory_customers_0_0_label"),
          fields: [
            {
              name: "name",
              type: "text",
              label: t("collections_directory_customers_0_0_name_label"),
              required: true,
              unique: true,
              admin: {
                description: t("collections_directory_customers_0_0_name_description"),
                placeholder: t("collections_directory_customers_0_0_name_placeholder"),
              },
            },
            {
              type: "row",
              fields: [
                {
                  name: "type",
                  type: "select",
                  label: t("collections_directory_customers_0_0_1_type_label"),
                  options: [
                    {
                      value: "Ship manager",
                      label: t("collections_directory_customers_0_0_1_type_options_ship_manager_label"),
                    },
                    {
                      value: "Shipowner",
                      label: t("collections_directory_customers_0_0_1_type_options_shipowner_label"),
                    },
                    {
                      value: "Offshore / oil & gas",
                      label: t("collections_directory_customers_0_0_1_type_options_offshore_oil_gas_label"),
                    },
                    {
                      value: "Industrial",
                      label: t("collections_directory_customers_0_0_1_type_options_industrial_label"),
                    },
                    {
                      value: "Shipyard / repair",
                      label: t("collections_directory_customers_0_0_1_type_options_shipyard_repair_label"),
                    },
                  ],
                  admin: {
                    description: t("collections_directory_customers_0_0_1_type_description"),
                    placeholder: words(t("collections_directory_customers_0_0_1_type_placeholder")),
                  },
                },
                {
                  name: "segment",
                  type: "select",
                  label: t("collections_directory_customers_0_0_1_segment_label"),
                  options: [
                    { value: "Marine", label: t("collections_directory_customers_0_0_1_segment_options_marine_label") },
                    {
                      value: "Offshore",
                      label: t("collections_directory_customers_0_0_1_segment_options_offshore_label"),
                    },
                    {
                      value: "Onshore",
                      label: t("collections_directory_customers_0_0_1_segment_options_onshore_label"),
                    },
                    {
                      value: "Oil & gas",
                      label: t("collections_directory_customers_0_0_1_segment_options_oil_gas_label"),
                    },
                    {
                      value: "Shipbuilding & repair",
                      label: t("collections_directory_customers_0_0_1_segment_options_shipbuilding_repair_label"),
                    },
                    {
                      value: "Industrial",
                      label: t("collections_directory_customers_0_0_1_segment_options_industrial_label"),
                    },
                  ],
                  admin: {
                    description: t("collections_directory_customers_0_0_1_segment_description"),
                    placeholder: words(t("collections_directory_customers_0_0_1_segment_placeholder")),
                  },
                },
                {
                  name: "country",
                  type: "text",
                  label: t("collections_directory_customers_0_0_1_country_label"),
                  admin: {
                    description: t("collections_directory_customers_0_0_1_country_description"),
                    placeholder: t("collections_directory_customers_0_0_1_country_placeholder"),
                  },
                },
              ],
            },
            {
              name: "contactEmail",
              type: "email",
              label: t("collections_directory_customers_0_0_contact_email_label"),
              admin: {
                description: t("collections_directory_customers_0_0_contact_email_description"),
                placeholder: t("collections_directory_customers_0_0_contact_email_placeholder"),
              },
            },
            {
              name: "leadSource",
              type: "text",
              label: t("collections_directory_customers_0_0_lead_source_label"),
              admin: {
                description: t("collections_directory_customers_0_0_lead_source_description"),
                placeholder: t("collections_directory_customers_0_0_lead_source_placeholder"),
              },
            },
            {
              name: "portPreferences",
              type: "select",
              label: t("collections_directory_customers_0_0_port_preferences_label"),
              hasMany: true,
              options: PORT_OPTIONS,
              admin: {
                description: t("collections_directory_customers_0_0_port_preferences_description"),
                placeholder: words(t("collections_directory_customers_0_0_port_preferences_placeholder")),
              },
            },
            contactsField,
          ],
        },
        {
          label: t("collections_directory_customers_0_1_label"),
          fields: [
            {
              type: "row",
              fields: [
                {
                  name: "billingEntity",
                  type: "text",
                  label: t("collections_directory_customers_0_1_0_billing_entity_label"),
                  admin: {
                    description: t("collections_directory_customers_0_1_0_billing_entity_description"),
                    placeholder: t("collections_directory_customers_0_1_0_billing_entity_placeholder"),
                  },
                },
                {
                  name: "taxId",
                  type: "text",
                  label: t("collections_directory_customers_0_1_0_tax_id_label"),
                  admin: {
                    description: t("collections_directory_customers_0_1_0_tax_id_description"),
                    placeholder: t("collections_directory_customers_0_1_0_tax_id_placeholder"),
                  },
                },
              ],
            },
            {
              type: "row",
              fields: [
                {
                  name: "paymentTermsDays",
                  type: "number",
                  label: t("collections_directory_customers_0_1_1_payment_terms_days_label"),
                  min: 0,
                  admin: {
                    description: t("collections_directory_customers_0_1_1_payment_terms_days_description"),
                    placeholder: t("collections_directory_customers_0_1_1_payment_terms_days_placeholder"),
                  },
                },
                {
                  name: "currency",
                  type: "select",
                  label: t("collections_directory_customers_0_1_1_currency_label"),
                  options: CURRENCIES,
                  defaultValue: "USD",
                  admin: {
                    description: t("collections_directory_customers_0_1_1_currency_description"),
                    placeholder: words(t("collections_directory_customers_0_1_1_currency_placeholder")),
                  },
                },
                {
                  name: "creditLimit",
                  type: "number",
                  label: t("collections_directory_customers_0_1_1_credit_limit_label"),
                  min: 0,
                  admin: {
                    description: t("collections_directory_customers_0_1_1_credit_limit_description"),
                    placeholder: t("collections_directory_customers_0_1_1_credit_limit_placeholder"),
                  },
                },
              ],
            },
            {
              name: "registration",
              type: "group",
              label: t("collections_directory_customers_0_1_registration_label"),
              admin: {
                description: t("collections_directory_customers_0_1_registration_description"),
              },
              fields: [
                {
                  type: "row",
                  fields: [
                    {
                      name: "status",
                      type: "select",
                      label: t("collections_directory_customers_0_1_registration_0_status_label"),
                      options: [
                        {
                          value: "Not registered",
                          label: t(
                            "collections_directory_customers_0_1_registration_0_status_options_not_registered_label",
                          ),
                        },
                        {
                          value: "Documents requested",
                          label: t(
                            "collections_directory_customers_0_1_registration_0_status_options_documents_requested_label",
                          ),
                        },
                        {
                          value: "Under review",
                          label: t(
                            "collections_directory_customers_0_1_registration_0_status_options_under_review_label",
                          ),
                        },
                        {
                          value: "Approved vendor",
                          label: t(
                            "collections_directory_customers_0_1_registration_0_status_options_approved_vendor_label",
                          ),
                        },
                        {
                          value: "Renewal overdue",
                          label: t(
                            "collections_directory_customers_0_1_registration_0_status_options_renewal_overdue_label",
                          ),
                        },
                      ],
                      admin: {
                        description: t("collections_directory_customers_0_1_registration_0_status_description"),
                        placeholder: words(t("collections_directory_customers_0_1_registration_0_status_placeholder")),
                      },
                    },
                    {
                      name: "portal",
                      type: "text",
                      label: t("collections_directory_customers_0_1_registration_0_portal_label"),
                      admin: {
                        description: t("collections_directory_customers_0_1_registration_0_portal_description"),
                        placeholder: t("collections_directory_customers_0_1_registration_0_portal_placeholder"),
                      },
                    },
                  ],
                },
                {
                  type: "row",
                  fields: [
                    {
                      name: "since",
                      type: "date",
                      label: t("collections_directory_customers_0_1_registration_1_since_label"),
                      admin: {
                        description: t("collections_directory_customers_0_1_registration_1_since_description"),
                      },
                    },
                    {
                      name: "renewBy",
                      type: "date",
                      label: t("collections_directory_customers_0_1_registration_1_renew_by_label"),
                      admin: {
                        description: t("collections_directory_customers_0_1_registration_1_renew_by_description"),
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
      name: "contactRule",
      type: "select",
      label: t("collections_directory_customers_contact_rule_label"),
      options: CONTACT_RULE_OPTIONS,
      custom: {
        ...tones({ allowed: "success", "one-follow-up": "warning", "do-not-chase": "error" }),
        about: t("collections_directory_customers_contact_rule_custom_about"),
      },
      defaultValue: "allowed",
      admin: {
        position: "sidebar",
        description: t("collections_directory_customers_contact_rule_description"),
        placeholder: words(t("collections_directory_customers_contact_rule_placeholder")),
      },
    },
    computed(
      {
        name: "contactNote",
        type: "text",
        label: t("collections_directory_customers_2_label"),
        admin: {
          position: "sidebar",
          description: t("collections_directory_customers_2_description"),
        },
      },
      (c, req) =>
        inLanguage(
          req,
          CONTACT_NOTE[typeof c.contactRule === "string" ? c.contactRule : "allowed"] ?? CONTACT_NOTE.allowed!,
        ),
    ),
    {
      name: "doNotChase",
      type: "checkbox",
      label: t("collections_directory_customers_do_not_chase_label"),
      defaultValue: false,
      admin: {
        position: "sidebar",
        description: t("collections_directory_customers_do_not_chase_description"),
      },
      custom: {
        about: t("collections_directory_customers_do_not_chase_custom_about"),
      },
    },
    {
      name: "accountOwner",
      type: "relationship",
      label: t("collections_directory_customers_account_owner_label"),
      relationTo: "users",
      admin: {
        position: "sidebar",
        description: t("collections_directory_customers_account_owner_description"),
        placeholder: words(t("collections_directory_customers_account_owner_placeholder")),
      },
    },
    {
      name: "fleetSize",
      type: "number",
      label: t("collections_directory_customers_fleet_size_label"),
      min: 0,
      admin: {
        position: "sidebar",
        description: t("collections_directory_customers_fleet_size_description"),
        placeholder: t("collections_directory_customers_fleet_size_placeholder"),
      },
    },
    {
      name: "vessels",
      type: "join",
      collection: "vessels",
      on: "customer",
      admin: {
        defaultColumns: ["name", "imo", "vesselType"],
        description: t("collections_directory_customers_vessels_description"),
      },
    },
  ],
};

export const Vessels: CollectionConfig = {
  slug: "vessels",
  labels: {
    singular: t("collections_directory_vessels_labels_singular"),
    plural: t("collections_directory_vessels_labels_plural"),
  },
  admin: {
    useAsTitle: "name",
    defaultColumns: ["name", "imo", "vesselType", "customer"],
    group: t("collections_directory_vessels_group"),
  },
  access: deskAccess,
  fields: [
    {
      type: "row",
      fields: [
        {
          name: "name",
          type: "text",
          label: t("collections_directory_vessels_0_name_label"),
          required: true,
          admin: {
            description: t("collections_directory_vessels_0_name_description"),
            placeholder: t("collections_directory_vessels_0_name_placeholder"),
          },
        },
        {
          name: "imo",
          type: "text",
          label: t("collections_directory_vessels_0_imo_label"),
          unique: true,
          admin: {
            description: t("collections_directory_vessels_0_imo_description"),
            placeholder: t("collections_directory_vessels_0_imo_placeholder"),
          },
          validate: field(fields.imo),
        },
      ],
    },
    {
      type: "row",
      fields: [
        {
          name: "vesselType",
          type: "select",
          label: t("collections_directory_vessels_1_vessel_type_label"),
          options: [
            {
              value: "Bulk carrier",
              label: t("collections_directory_vessels_1_vessel_type_options_bulk_carrier_label"),
            },
            { value: "Tanker", label: t("collections_directory_vessels_1_vessel_type_options_tanker_label") },
            { value: "Container", label: t("collections_directory_vessels_1_vessel_type_options_container_label") },
            {
              value: "General cargo",
              label: t("collections_directory_vessels_1_vessel_type_options_general_cargo_label"),
            },
            { value: "Reefer", label: t("collections_directory_vessels_1_vessel_type_options_reefer_label") },
            {
              value: "Offshore supply",
              label: t("collections_directory_vessels_1_vessel_type_options_offshore_supply_label"),
            },
            {
              value: "Platform / rig",
              label: t("collections_directory_vessels_1_vessel_type_options_platform_rig_label"),
            },
            { value: "Ferry", label: t("collections_directory_vessels_1_vessel_type_options_ferry_label") },
          ],
          admin: {
            description: t("collections_directory_vessels_1_vessel_type_description"),
            placeholder: words(t("collections_directory_vessels_1_vessel_type_placeholder")),
          },
        },
        {
          name: "flag",
          type: "text",
          label: t("collections_directory_vessels_1_flag_label"),
          admin: {
            description: t("collections_directory_vessels_1_flag_description"),
            placeholder: t("collections_directory_vessels_1_flag_placeholder"),
          },
        },
      ],
    },
    {
      name: "customer",
      type: "relationship",
      relationTo: "customers",
      required: true,
      label: t("collections_directory_vessels_customer_label"),
      admin: {
        description: t("collections_directory_vessels_customer_description"),
        placeholder: words(t("collections_directory_vessels_customer_placeholder")),
      },
    },
    {
      name: "manager",
      type: "text",
      label: t("collections_directory_vessels_manager_label"),
      admin: {
        description: t("collections_directory_vessels_manager_description"),
        placeholder: t("collections_directory_vessels_manager_placeholder"),
      },
    },
    {
      name: "notes",
      type: "textarea",
      label: t("collections_directory_vessels_notes_label"),
      localized: true,
      admin: {
        description: t("collections_directory_vessels_notes_description"),
        placeholder: t("collections_directory_vessels_notes_placeholder"),
      },
    },
  ],
};

export const Suppliers: CollectionConfig = {
  slug: "suppliers",
  labels: {
    singular: t("collections_directory_suppliers_labels_singular"),
    plural: t("collections_directory_suppliers_labels_plural"),
  },
  admin: {
    useAsTitle: "name",
    defaultColumns: ["name", "kind", "city", "status", "onTime"],
    group: t("collections_directory_suppliers_group"),
  },
  access: deskAccess,
  hooks: {
    afterChange: [
      async ({ doc, previousDoc, req, operation }) => {
        const before = previousDoc?.bank?.iban;
        if (operation === "update" && doc.bank?.iban && before && doc.bank.iban !== before) {
          await logActivity(req, {
            kind: "alert",
            entity: `suppliers/${doc.id}`,
            text: t("collections_directory_suppliers_after_change_text", { name: doc.name }),
          });
        }
        return doc;
      },
    ],
    beforeChange: [
      ({ data, originalDoc }) => {
        if (originalDoc?.bank?.iban && data.bank?.iban && data.bank.iban !== originalDoc.bank.iban) {
          data.bank = { ...data.bank, verified: false, verifiedBy: null, verifiedAt: null };
        }
        return data;
      },
    ],
  },
  fields: [
    {
      type: "tabs",
      tabs: [
        {
          label: t("collections_directory_suppliers_0_0_label"),
          fields: [
            {
              type: "row",
              fields: [
                {
                  name: "name",
                  type: "text",
                  label: t("collections_directory_suppliers_0_0_0_name_label"),
                  required: true,
                  unique: true,
                  admin: {
                    description: t("collections_directory_suppliers_0_0_0_name_description"),
                    placeholder: t("collections_directory_suppliers_0_0_0_name_placeholder"),
                  },
                },
                {
                  name: "city",
                  type: "text",
                  label: t("collections_directory_suppliers_0_0_0_city_label"),
                  admin: {
                    description: t("collections_directory_suppliers_0_0_0_city_description"),
                    placeholder: t("collections_directory_suppliers_0_0_0_city_placeholder"),
                  },
                },
                {
                  name: "country",
                  type: "text",
                  label: t("collections_directory_suppliers_0_0_0_country_label"),
                  defaultValue: "Egypt",
                  admin: {
                    description: t("collections_directory_suppliers_0_0_0_country_description"),
                    placeholder: t("collections_directory_suppliers_0_0_0_country_placeholder"),
                  },
                },
              ],
            },
            {
              name: "categories",
              type: "select",
              label: t("collections_directory_suppliers_0_0_categories_label"),
              hasMany: true,
              options: CATEGORY_OPTIONS,
              admin: {
                description: t("collections_directory_suppliers_0_0_categories_description"),
                placeholder: words(t("collections_directory_suppliers_0_0_categories_placeholder")),
              },
            },
            {
              type: "row",
              fields: [
                {
                  name: "currency",
                  type: "select",
                  label: t("collections_directory_suppliers_0_0_2_currency_label"),
                  options: CURRENCIES,
                  defaultValue: "EGP",
                  admin: {
                    description: t("collections_directory_suppliers_0_0_2_currency_description"),
                    placeholder: words(t("collections_directory_suppliers_0_0_2_currency_placeholder")),
                  },
                },
                {
                  name: "terms",
                  type: "text",
                  label: t("collections_directory_suppliers_0_0_2_terms_label"),
                  admin: {
                    description: t("collections_directory_suppliers_0_0_2_terms_description"),
                    placeholder: t("collections_directory_suppliers_0_0_2_terms_placeholder"),
                  },
                },
              ],
            },
            {
              name: "contact",
              type: "text",
              label: t("collections_directory_suppliers_0_0_contact_label"),
              admin: {
                description: t("collections_directory_suppliers_0_0_contact_description"),
                placeholder: t("collections_directory_suppliers_0_0_contact_placeholder"),
              },
            },
            {
              name: "emailDomain",
              type: "text",
              label: t("collections_directory_suppliers_0_0_email_domain_label"),
              admin: {
                description: t("collections_directory_suppliers_0_0_email_domain_description"),
                placeholder: t("collections_directory_suppliers_0_0_email_domain_placeholder"),
              },
            },
            contactsField,
          ],
        },
        {
          label: t("collections_directory_suppliers_0_1_label"),
          fields: [
            {
              type: "row",
              fields: [
                {
                  name: "replyHrs",
                  type: "number",
                  label: t("collections_directory_suppliers_0_1_0_reply_hrs_label"),
                  min: 0,
                  admin: {
                    description: t("collections_directory_suppliers_0_1_0_reply_hrs_description"),
                    placeholder: t("collections_directory_suppliers_0_1_0_reply_hrs_placeholder"),
                  },
                  custom: {
                    number: { unit: "hours" as const },
                    toneWhen: [{ when: { replyHrs: { greater_than: 24 } }, tone: "warning" }],
                  },
                },
                {
                  name: "onTime",
                  type: "number",
                  label: t("collections_directory_suppliers_0_1_0_on_time_label"),
                  min: 0,
                  max: 100,
                  admin: {
                    description: t("collections_directory_suppliers_0_1_0_on_time_description"),
                    placeholder: t("collections_directory_suppliers_0_1_0_on_time_placeholder"),
                  },
                  custom: {
                    ...formats.percent(0),
                    gauge: { max: 100 },
                    toneWhen: [
                      { when: { onTime: { less_than: 85 } }, tone: "warning" },
                      { when: {}, tone: "success" },
                    ],
                  },
                },
                {
                  name: "compliance",
                  type: "number",
                  label: t("collections_directory_suppliers_0_1_0_compliance_label"),
                  min: 0,
                  max: 100,
                  admin: {
                    description: t("collections_directory_suppliers_0_1_0_compliance_description"),
                    placeholder: t("collections_directory_suppliers_0_1_0_compliance_placeholder"),
                  },
                },
              ],
            },
            {
              type: "row",
              fields: [
                {
                  name: "rfqCount",
                  type: "number",
                  label: t("collections_directory_suppliers_0_1_1_rfq_count_label"),
                  min: 0,
                  admin: {
                    readOnly: true,
                    description: t("collections_directory_suppliers_0_1_1_rfq_count_description"),
                  },
                },
                {
                  name: "poCount",
                  type: "number",
                  label: t("collections_directory_suppliers_0_1_1_po_count_label"),
                  min: 0,
                  admin: {
                    readOnly: true,
                    description: t("collections_directory_suppliers_0_1_1_po_count_description"),
                  },
                },
                computed(
                  {
                    name: "openRfqs",
                    type: "number",
                    label: t("collections_directory_suppliers_0_1_1_2_label"),
                    admin: {
                      description: t("collections_directory_suppliers_0_1_1_2_description"),
                    },
                  },
                  async (s, req) => (await openRfqs(req)).filter((r) => idOf(r.supplier) === s.id).length,
                ),
              ],
            },
          ],
        },
        {
          label: t("collections_directory_suppliers_0_2_label"),
          fields: [
            {
              name: "bank",
              type: "group",
              label: t("collections_directory_suppliers_0_2_bank_label"),
              admin: {
                description: t("collections_directory_suppliers_0_2_bank_description"),
              },
              access: { read: ({ req }) => Boolean(req.user) },
              fields: [
                {
                  type: "row",
                  fields: [
                    {
                      name: "beneficiary",
                      type: "text",
                      label: t("collections_directory_suppliers_0_2_bank_0_beneficiary_label"),
                      admin: {
                        description: t("collections_directory_suppliers_0_2_bank_0_beneficiary_description"),
                        placeholder: t("collections_directory_suppliers_0_2_bank_0_beneficiary_placeholder"),
                      },
                    },
                    {
                      name: "bankName",
                      type: "text",
                      label: t("collections_directory_suppliers_0_2_bank_0_bank_name_label"),
                      admin: {
                        description: t("collections_directory_suppliers_0_2_bank_0_bank_name_description"),
                        placeholder: t("collections_directory_suppliers_0_2_bank_0_bank_name_placeholder"),
                      },
                    },
                  ],
                },
                {
                  name: "iban",
                  type: "text",
                  label: t("collections_directory_suppliers_0_2_bank_iban_label"),
                  admin: {
                    description: t("collections_directory_suppliers_0_2_bank_iban_description"),
                    placeholder: t("collections_directory_suppliers_0_2_bank_iban_placeholder"),
                  },
                  custom: {
                    about: t("collections_directory_suppliers_0_2_bank_iban_custom_about"),
                  },
                },
                {
                  type: "row",
                  fields: [
                    {
                      name: "verified",
                      type: "checkbox",
                      label: t("collections_directory_suppliers_0_2_bank_2_verified_label"),
                      defaultValue: false,
                      admin: {
                        description: t("collections_directory_suppliers_0_2_bank_2_verified_description"),
                      },
                    },
                    {
                      name: "verifiedBy",
                      type: "relationship",
                      label: t("collections_directory_suppliers_0_2_bank_2_verified_by_label"),
                      relationTo: "users",
                      admin: {
                        description: t("collections_directory_suppliers_0_2_bank_2_verified_by_description"),
                        placeholder: words(t("collections_directory_suppliers_0_2_bank_2_verified_by_placeholder")),
                      },
                    },
                    {
                      name: "verifiedAt",
                      type: "date",
                      label: t("collections_directory_suppliers_0_2_bank_2_verified_at_label"),
                      admin: {
                        description: t("collections_directory_suppliers_0_2_bank_2_verified_at_description"),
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
      name: "kind",
      type: "select",
      label: t("collections_directory_suppliers_kind_label"),
      defaultValue: "local",
      options: [
        { label: t("collections_directory_suppliers_kind_options_local_label"), value: "local" },
        { label: t("collections_directory_suppliers_kind_options_agency_label"), value: "agency" },
        { label: t("collections_directory_suppliers_kind_options_own_stock_label"), value: "own-stock" },
      ],
      admin: {
        position: "sidebar",
        description: t("collections_directory_suppliers_kind_description"),
        placeholder: words(t("collections_directory_suppliers_kind_placeholder")),
      },
    },
    {
      name: "status",
      type: "select",
      label: t("collections_directory_suppliers_status_label"),
      defaultValue: "Approved",
      options: [
        { value: "New", label: t("collections_directory_suppliers_status_options_new_label") },
        { value: "Trial", label: t("collections_directory_suppliers_status_options_trial_label") },
        { value: "Approved", label: t("collections_directory_suppliers_status_options_approved_label") },
        { value: "On watch", label: t("collections_directory_suppliers_status_options_on_watch_label") },
        { value: "Blocked", label: t("collections_directory_suppliers_status_options_blocked_label") },
      ],
      access: { update: isManagement },
      admin: {
        position: "sidebar",
        description: t("collections_directory_suppliers_status_description"),
        placeholder: words(t("collections_directory_suppliers_status_placeholder")),
      },
    },
    {
      name: "source",
      type: "text",
      label: t("collections_directory_suppliers_source_label"),
      admin: {
        position: "sidebar",
        readOnly: true,
        description: t("collections_directory_suppliers_source_description"),
      },
    },
  ],
};

export const Media: CollectionConfig = {
  slug: "media",
  labels: {
    singular: t("collections_directory_media_labels_singular"),
    plural: t("collections_directory_media_labels_plural"),
  },
  upload: true,
  admin: { useAsTitle: "filename", group: t("collections_directory_media_group") },
  access: deskAccess,
  fields: [
    {
      name: "alt",
      type: "text",
      label: t("collections_directory_media_alt_label"),
      admin: {
        description: t("collections_directory_media_alt_description"),
        placeholder: t("collections_directory_media_alt_placeholder"),
      },
    },
    {
      name: "kind",
      type: "select",
      label: t("collections_directory_media_kind_label"),
      options: [
        { value: "RFQ attachment", label: t("collections_directory_media_kind_options_rfq_attachment_label") },
        { value: "Supplier offer", label: t("collections_directory_media_kind_options_supplier_offer_label") },
        { value: "Certificate", label: t("collections_directory_media_kind_options_certificate_label") },
        { value: "SDS / TDS", label: t("collections_directory_media_kind_options_sds_tds_label") },
        { value: "Delivery note / POD", label: t("collections_directory_media_kind_options_delivery_note_pod_label") },
        { value: "Customer PO", label: t("collections_directory_media_kind_options_customer_po_label") },
        { value: "Portal receipt", label: t("collections_directory_media_kind_options_portal_receipt_label") },
        { value: "Other", label: t("collections_directory_media_kind_options_other_label") },
      ],
      admin: {
        description: t("collections_directory_media_kind_description"),
        placeholder: words(t("collections_directory_media_kind_placeholder")),
      },
    },
  ],
};
