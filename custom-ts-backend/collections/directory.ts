import * as fields from "../../validators/fields.ts";
import { computedHook, inLanguage, idOf, logActivity } from "../../lib/collections.ts";
import { t } from "../../lib/i18n.ts";
import { field } from "saastemlycrm-design-system/payload";
import type { CollectionConfig, PayloadRequest } from "payload";
import type { At } from "saastemlycrm-design-system/contracts";
import collectionsSharedJson from "../../payloadcms-config-backend/collections/shared.json";

const OUTSTANDING_RFQ_STATUSES = collectionsSharedJson.OUTSTANDING_RFQ_STATUSES;

export async function openRfqs(req: PayloadRequest): Promise<Record<string, unknown>[]> {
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

export const CONTACT_NOTE: Record<string, { en: string; ar: string }> = {
  allowed: t("collections_directory_contact_note_allowed"),
  "one-follow-up": t("collections_directory_contact_note_one_follow_up"),
  "do-not-chase": t("collections_directory_contact_note_do_not_chase"),
};

export const customersBeforeChange: At<CollectionConfig, ["hooks", "beforeChange", number]> = ({ data }) => {
  if (data.contactRule) data.doNotChase = data.contactRule === "do-not-chase";
  else if (data.doNotChase) data.contactRule = "do-not-chase";
  return data;
};

export const customersContactNote = computedHook((c, req) =>
  inLanguage(req, CONTACT_NOTE[typeof c.contactRule === "string" ? c.contactRule : "allowed"] ?? CONTACT_NOTE.allowed!),
);

export const vesselsImoValidate: At<
  CollectionConfig,
  ["fields", number, { type: "row" }, "fields", number, { type: "text" }, "validate"]
> = field(fields.imo);

export const suppliersWebsiteValidate: At<
  CollectionConfig,
  ["fields", number, { type: "tabs" }, "tabs", number, "fields", number, { type: "text" }, "validate"]
> = field(fields.website);

export const suppliersAfterChange: At<CollectionConfig, ["hooks", "afterChange", number]> = async ({
  doc,
  previousDoc,
  req,
  operation,
}) => {
  const before = previousDoc?.bank?.iban;
  if (operation === "update" && doc.bank?.iban && before && doc.bank.iban !== before) {
    await logActivity(req, {
      kind: "alert",
      entity: `suppliers/${doc.id}`,
      text: t("collections_directory_suppliers_after_change_text", { name: doc.name }),
    });
  }
  return doc;
};

export const suppliersBeforeChange: At<CollectionConfig, ["hooks", "beforeChange", number]> = ({
  data,
  originalDoc,
}) => {
  if (originalDoc?.bank?.iban && data.bank?.iban && data.bank.iban !== originalDoc.bank.iban) {
    data.bank = { ...data.bank, verified: false, verifiedBy: null, verifiedAt: null };
  }
  return data;
};

export const suppliersOpenRfqs = computedHook(
  async (s, req) => (await openRfqs(req)).filter((r) => idOf(r.supplier) === s.id).length,
);

export const suppliersBankAccessRead: At<
  CollectionConfig,
  ["fields", number, { type: "tabs" }, "tabs", number, "fields", number, { type: "group" }, "access", "read"]
> = ({ req }) => Boolean(req.user);
