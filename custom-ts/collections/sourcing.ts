import * as fields from "../../validators/fields.ts";
import type { FieldHook, Condition, CollectionConfig, PayloadRequest } from "payload";
import { REMINDERS } from "../../payloadcms-config/collections/sourcing.ts";
import { computedHook, inLanguage, idOf, logActivity, scalar } from "../../lib/collections.ts";
import { t } from "../../lib/i18n.ts";
import { field } from "saastemlycrm-design-system/payload";
import { SUPPLIER_RFQ_STATUS_OPTIONS, OPEN_RFQ_STATUSES } from "../../payloadcms-config/collections/shared.ts";
import type { At } from "saastemlycrm-design-system/contracts";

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

export const CHANNEL_WORDS: Record<string, { en: string; ar: string }> = {
  WhatsApp: t("collections_sourcing_channel_words_whats_app"),
  Phone: t("collections_sourcing_channel_words_phone"),
  "Customer portal": t("collections_sourcing_channel_words_customer_portal"),
};

export const RFQ_STATUS_AR: Record<string, string> = Object.fromEntries(
  SUPPLIER_RFQ_STATUS_OPTIONS.map((o) => [o.value, o.label.ar]),
);

export async function historyApproved(req: PayloadRequest): Promise<boolean> {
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

export const intakeMessagesAccessRead: At<CollectionConfig, ["access", "read"]> = ({ req }) => Boolean(req.user);

export const intakeMessagesBeforeChange: At<CollectionConfig, ["hooks", "beforeChange", number]> = ({
  data,
  originalDoc,
}) => {
  data.urgency = urgencyOf({ ...originalDoc, ...data });
  return data;
};

export const intakeMessagesCondition: Condition = (data) => Boolean(data?.match?.candidates?.length);

export const intakeMessagesCandidates = computedHook((m) =>
  (((m.match as Record<string, unknown> | undefined)?.candidates as Record<string, unknown>[] | undefined) ?? []).map(
    (c) => ({
      ...c,
      confidencePct: typeof c.confidence === "number" ? Math.round(c.confidence * 100) : undefined,
    }),
  ),
);

export const intakeMessagesUncertain = computedHook((m) =>
  ((m.offerDraft as { uncertain?: unknown }[] | undefined) ?? [])
    .map((d) => scalar(d.uncertain))
    .filter(Boolean)
    .join("\n"),
);

export const intakeMessagesHistoryCondition: At<
  CollectionConfig,
  ["fields", number, { type: "group" }, "admin", "condition"]
> = (data) => data?.source === "History import";

export const intakeMessagesHistoryLockedAfterRead: At<
  CollectionConfig,
  ["fields", number, { type: "group" }, "fields", number, { type: "checkbox" }, "hooks", "afterRead", number]
> = ({ req }: { req: PayloadRequest }) => historyApproved(req);

export const intakeMessagesVia = computedHook((m, req) => {
  const mailbox = scalar(m.mailbox);
  if (m.channel === "Email") return mailbox.startsWith("Gmail") ? mailbox : `Outlook · ${mailbox || "sales@"}`;
  if (m.channel === "Website form") return inLanguage(req, t("collections_sourcing_intake_messages_9"));
  return inLanguage(req, CHANNEL_WORDS[scalar(m.channel)] ?? { en: scalar(m.channel), ar: scalar(m.channel) });
});

export const intakeMessagesFileCount = computedHook((m, req) => {
  const n = ((m.files as unknown[] | undefined) ?? []).length;
  const ar = n === 1 ? "ملف واحد" : n === 2 ? "ملفان" : n <= 10 ? `${n} ملفات` : `${n} ملفًا`;
  return n ? inLanguage(req, { en: `${n} file${n === 1 ? "" : "s"}`, ar }) : "";
});

export const intakeMessagesUrgencyTag = computedHook((m, req) =>
  Number(m.urgency) >= 3
    ? inLanguage(req, t("collections_sourcing_intake_messages", { urgency: Number(m.urgency) }))
    : "",
);

export const supplierRfqsBeforeValidate: At<CollectionConfig, ["hooks", "beforeValidate", number]> = async ({
  data,
  operation,
  req,
}) => {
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
};

export const supplierRfqsBeforeChange: At<CollectionConfig, ["hooks", "beforeChange", number]> = ({ data }) => {
  if (["Replied", "Revised offer received", "Declined"].includes(String(data.status))) data.nextReminderAt = null;
  return data;
};

export const supplierRfqsAfterChange: At<CollectionConfig, ["hooks", "afterChange", number]> = async ({
  doc,
  previousDoc,
  req,
}) => {
  if (!req.context?.seed && previousDoc?.status !== doc.status)
    await logActivity(req, {
      case: idOf(doc.case),
      text: {
        en: `${doc.reference}: ${previousDoc?.status ?? "—"} → ${doc.status}.`,
        ar: `${doc.reference}: ${RFQ_STATUS_AR[previousDoc?.status] ?? previousDoc?.status ?? "—"} ← ${RFQ_STATUS_AR[doc.status] ?? doc.status}.`,
      },
    });
  return doc;
};

export const supplierRfqsSupplierQuestionCondition: At<
  CollectionConfig,
  ["fields", number, { type: "textarea" }, "admin", "condition"]
> = (_, s) => s?.status === "Clarification needed";

export const supplierRfqsAnonymisedValidate: At<
  CollectionConfig,
  ["fields", number, { type: "checkbox" }, "validate"]
> = field(fields.clientHidden);

export const offersAccessRead: At<CollectionConfig, ["access", "read"]> = ({ req }) => Boolean(req.user);

export const offersBeforeChange: At<CollectionConfig, ["hooks", "beforeChange", number]> = async ({
  data,
  req,
  operation,
}) => {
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
};

export const offersAfterChange: At<CollectionConfig, ["hooks", "afterChange", number]> = async ({
  doc,
  operation,
  req,
}) => {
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
};

export const offersEnteredByDefaultValue: At<
  CollectionConfig,
  ["fields", number, { type: "relationship" }, "defaultValue"]
> = ({ user }) => user?.id as string;

export const supplierRfqsReminderState = computedHook(reminderState);

export const confidencePercent: FieldHook = ({ siblingData }) =>
  typeof siblingData?.confidence === "number" ? Math.round(siblingData.confidence * 100) : undefined;
