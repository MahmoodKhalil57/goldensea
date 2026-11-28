import { optionKey, arabicOf, t } from "../../lib/i18n.ts";
import type { Config } from "../../lib/config.ts";
import { choices } from "../../lib/collections.ts";
import type { CollectionConfig, Field } from "payload";
import { asText, type Words } from "saastemlycrm-design-system/payload";

export const ROLES = ["supply-chain", "management", "sales", "operations", "finance-director", "office-admin"].map(
  (value) => ({ value, label: t(optionKey("role", value)).en }),
);

const ROLE_AR: Record<string, string> = arabicOf("role", [
  "supply-chain",
  "management",
  "sales",
  "operations",
  "finance-director",
  "office-admin",
]);
export const ROLE_OPTIONS = ROLES.map((r) => ({ value: r.value, label: { en: r.label, ar: ROLE_AR[r.value]! } }));

export const CURRENCIES = ["EGP", "USD", "EUR"];
export const PORTS = ["Port Said", "Suez", "Damietta", "Alexandria", "Abu Qir", "Dekheila", "Offshore"];
export const PORT_OPTIONS = choices(
  PORTS,
  arabicOf("port", ["Port Said", "Suez", "Damietta", "Alexandria", "Abu Qir", "Dekheila", "Offshore"]),
);
export const WAREHOUSES = ["Cairo (6th October)", "Alexandria"];
export const WAREHOUSE_OPTIONS = choices(WAREHOUSES, arabicOf("warehouse", ["Cairo (6th October)", "Alexandria"]));

export const STORES = [
  "Engine stores",
  "Deck stores",
  "Cabin stores",
  "Electrical stores",
  "Safety stores",
  "Medicine stores",
  "Stationery stores",
  "Provision stores",
  "Bond stores",
];
export const STORE_OPTIONS = choices(
  STORES,
  arabicOf("store", [
    "Engine stores",
    "Deck stores",
    "Cabin stores",
    "Electrical stores",
    "Safety stores",
    "Medicine stores",
    "Stationery stores",
    "Provision stores",
    "Bond stores",
  ]),
);

export const UNITS = ["pcs", "EA", "kg", "ltr", "L", "m", "set", "roll", "pack", "can", "drum", "carton"];
export const UNIT_OPTIONS = choices(
  UNITS,
  arabicOf("unit", ["pcs", "EA", "kg", "ltr", "L", "m", "set", "roll", "pack", "can", "drum", "carton"]),
);

export const CASE_TYPES = [
  { label: t("collections_shared_case_types_rfq_label"), value: "rfq" },
  { label: t("collections_shared_case_types_service_label"), value: "service" },
  { label: t("collections_shared_case_types_held_label"), value: "held" },
];

export const SUPPLIER_RFQ_STATUSES = [
  "Draft",
  "Sent",
  "Awaiting reply",
  "Partial reply",
  "Clarification needed",
  "Escalated",
  "Replied",
  "Revised offer received",
  "Declined",
  "No response",
];
export const WAITING_RFQ_STATUSES = ["Sent", "Awaiting reply", "Escalated"];
export const AWAITING_REPLY_STATUSES = ["Awaiting reply", "Escalated"];
export const UNANSWERED_RFQ_STATUSES = [...WAITING_RFQ_STATUSES, "No response"];
export const OPEN_RFQ_STATUSES = [...WAITING_RFQ_STATUSES, "Partial reply", "Clarification needed"];
export const OUTSTANDING_RFQ_STATUSES = [...OPEN_RFQ_STATUSES, "No response"];
export const SUPPLIER_RFQ_STATUS_OPTIONS = choices(
  SUPPLIER_RFQ_STATUSES,
  arabicOf("supplier_rfq_statuse", [
    "Draft",
    "Sent",
    "Awaiting reply",
    "Partial reply",
    "Clarification needed",
    "Escalated",
    "Replied",
    "Revised offer received",
    "Declined",
    "No response",
  ]),
);

export const QUOTE_DECISIONS = [
  "Quotation prepared",
  "Awaiting management approval",
  "Submitted",
  "Awaiting customer decision",
  "Revision requested",
  "Won",
  "Lost",
  "Expired",
  "On hold",
];
export const QUOTE_DECISION_OPTIONS = choices(
  [...QUOTE_DECISIONS, "Partially won"],
  arabicOf("quote_decision", [
    "Quotation prepared",
    "Awaiting management approval",
    "Submitted",
    "Awaiting customer decision",
    "Revision requested",
    "Won",
    "Lost",
    "Expired",
    "On hold",
    "Partially won",
  ]),
);

export const CONTACT_RULES = ["allowed", "one-follow-up", "do-not-chase"].map((value) => ({
  value,
  label: t(optionKey("contact_rule", value)).en,
}));
const CONTACT_RULE_AR: Record<string, string> = arabicOf("contact_rule", ["allowed", "one-follow-up", "do-not-chase"]);
export const CONTACT_RULE_OPTIONS = CONTACT_RULES.map((r) => ({
  value: r.value,
  label: { en: r.label, ar: CONTACT_RULE_AR[r.value]! },
}));

export const deskAccess: Config<CollectionConfig["access"]> = {
  read: "#lib.collections.deskAccessRead",
  create: "#lib.collections.deskAccessCreate",
  update: "#lib.collections.deskAccessUpdate",
  delete: "#lib.collections.management",
};

export const financeAccess: Config<CollectionConfig["access"]> = {
  read: "#lib.collections.financeAccessRead",
  create: "#lib.collections.finance",
  update: "#lib.collections.finance",
  delete: "#lib.collections.management",
};

export interface FieldWords {
  hint?: Words;
  placeholder?: Words;
}

export const money = (name: string, label?: Words, extra: Partial<Field> = {}, words: FieldWords = {}): Config<Field> =>
  ({
    type: "row",
    fields: [
      {
        name,
        type: "number",
        label: label ?? name,
        min: 0,
        admin: {
          description: words.hint ?? t("collections_shared_money_0_description"),
          placeholder: words.placeholder ?? t("collections_shared_money_0_placeholder"),
        },
      },
      {
        name: `${name}Currency`,
        type: "select",
        label: t("collections_shared_money_1_label"),
        options: CURRENCIES,
        defaultValue: "EGP",
        admin: {
          description: t("collections_shared_money_1_description"),
          placeholder: t("collections_shared_money_1_placeholder"),
        },
      },
    ],
    ...extra,
  }) as Config<Field>;

export const evidence = (
  name = "evidence",
  label: Words = t("collections_shared_evidence"),
  words: FieldWords = {},
): Config<Field> => ({
  name,
  type: "upload",
  relationTo: "media",
  label,
  admin: {
    description: words.hint ?? t("collections_shared_evidence_description"),
  },
});

export const caseRef = (required = true, text: FieldWords = {}): Config<Field> => ({
  name: "case",
  type: "relationship",
  label: t("collections_shared_case_ref_label"),
  relationTo: "cases",
  required,
  index: true,
  admin: {
    description: text.hint ?? t("collections_shared_case_ref_description"),
    placeholder: asText(text.placeholder ?? t("collections_shared_case_ref_placeholder")),
  },
});
