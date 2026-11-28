import type { FieldHook, PayloadRequest, GlobalConfig } from "payload";
import { rowHook, DAY, TODAY, anyone, inLanguage, loggedIn } from "../../lib/collections.ts";
import { t } from "../../lib/i18n.ts";
import type { At } from "saastemlycrm-design-system/contracts";
import globalsIndexJson from "../../payloadcms-config-backend/globals/index.json";
import collectionsSharedJson from "../../payloadcms-config-backend/collections/shared.json";
import { type Row } from "../../validators/shared.ts";

const MAILBOXES = globalsIndexJson.MAILBOXES;
const CURRENCIES = collectionsSharedJson.CURRENCIES;

export const KIND_AR: Record<string, string> = {
  "Outlook mailbox": "صندوق بريد Outlook",
  "Gmail mailbox": "صندوق بريد Gmail",
  "Website form": "نموذج الموقع",
  WhatsApp: "WhatsApp",
  "AI extraction": "الاستخراج بالذكاء الاصطناعي",
  "E-invoicing (tax authority)": "الفاتورة الإلكترونية (مصلحة الضرائب)",
  "Document storage": "تخزين المستندات",
  Odoo: "Odoo",
};

type Pair = { en: string; ar: string };

export const ABOUT: Record<string, { title?: Pair; about: Pair }> = {
  "Outlook mailbox": {
    about: t("globals_index_about_outlook_mailbox_about"),
  },
  "Gmail mailbox": {
    about: t("globals_index_about_gmail_mailbox_about"),
  },
  "Website form": {
    title: t("globals_index_about_website_form_title"),
    about: t("globals_index_about_website_form_about"),
  },
  WhatsApp: {
    about: t("globals_index_about_whats_app_about"),
  },
  "E-invoicing (tax authority)": {
    title: t("globals_index_about_e_invoicing_tax_authority_title"),
    about: t("globals_index_about_e_invoicing_tax_authority_about"),
  },
  "AI extraction": {
    about: t("globals_index_about_ai_extraction_about"),
  },
  "Document storage": {
    title: t("globals_index_about_document_storage_title"),
    about: t("globals_index_about_document_storage_about"),
  },
  Odoo: {
    about: t("globals_index_about_odoo_about"),
  },
};

export const kindOf = (row: unknown) => {
  const kind = (row as Row | undefined)?.kind;
  return typeof kind === "string" ? kind : "";
};

const CAIRO = {
  timeZone: "Africa/Cairo",
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
} as const;

const cairo = { en: new Intl.DateTimeFormat("en-GB", CAIRO), ar: new Intl.DateTimeFormat("ar-u-nu-latn", CAIRO) };

export const cairoText = (v: unknown, req?: { locale?: unknown }) =>
  typeof v === "string" && v ? cairo[req?.locale === "ar" ? "ar" : "en"].format(new Date(v)) : "";

export const managementOnlyRead: At<GlobalConfig["access"], ["read"]> = anyone;

export const staffRead: At<GlobalConfig["access"], ["read"]> = loggedIn;

export const fxRatesBeforeChange: At<GlobalConfig, ["hooks", "beforeChange", number]> = ({ data }) => {
  const rates = (data.rates as { currency?: string; status?: string; date?: string }[] | undefined) ?? [];
  for (const cur of CURRENCIES) {
    const approved = rates.filter((r) => r.currency === cur && (r.status === "Active" || r.status === "Superseded"));
    approved.sort((a, b) => String(b.date).localeCompare(String(a.date)));
    approved.forEach((r, i) => (r.status = i === 0 ? "Active" : "Superseded"));
  }
  return data;
};

export const automationRulesStateAfterRead: At<
  GlobalConfig,
  ["fields", number, { type: "array" }, "fields", number, { type: "select" }, "hooks", "afterRead", number]
> = ({ siblingData }) => ((siblingData as { enabled?: unknown }).enabled === false ? "Paused" : "On");

export const automationRulesAiReviewAfterRead: At<
  GlobalConfig,
  ["fields", number, { type: "array" }, "fields", number, { type: "text" }, "hooks", "afterRead", number]
> = ({ siblingData, req }) => {
  const r = siblingData as { usesAI?: unknown; confidenceThreshold?: unknown };
  const pct = typeof r.confidenceThreshold === "number" ? Math.round(r.confidenceThreshold * 100) : null;
  const below = pct === null ? "" : inLanguage(req, t("globals_index_automation_rules_after_read_below", { pct }));
  const ai = r.usesAI ? inLanguage(req, t("globals_index_automation_rules_rules_ai_review_after_read_ai")) : "";
  return [ai, below].filter(Boolean).join(" · ") || undefined;
};

export const connectionFieldsExpiresInDays = rowHook(({ tokenExpiresAt: at }) =>
  typeof at === "string" && at ? Math.round((new Date(at).getTime() - TODAY.getTime()) / DAY) : null,
);

export const connectionFieldsTitle = rowHook((row, req) => {
  const kind = kindOf(row);
  return inLanguage(req, ABOUT[kind]?.title ?? { en: kind, ar: KIND_AR[kind] ?? kind });
});

export const connectionFieldsAbout = rowHook((row, req) => {
  const about = ABOUT[kindOf(row)]?.about;
  return about && inLanguage(req, about);
});

export const connectionFieldsPoll = rowHook((row, req) =>
  typeof row.pollEveryMinutes === "number"
    ? inLanguage(req, t("globals_index_connection_fields", { pollEveryMinutes: row.pollEveryMinutes }))
    : undefined,
);

export const connectionFieldsReceived = rowHook(async (row, req) => {
  if (row.emailsImported == null) return null;
  const or: Row[] = [];
  if (typeof row.account === "string" && row.account) or.push({ mailbox: { equals: row.account } });
  if (row.kind === "Website form") or.push({ channel: { equals: "Website form" } });
  const live = or.length
    ? (await req.payload.count({ collection: "intake-messages" as never, where: { or } as never })).totalDocs
    : 0;
  return (Number(row.emailsImported) || 0) + live;
});

export const integrationsEmailImportApprovedByAccessUpdate: At<
  GlobalConfig,
  ["fields", number, { type: "group" }, "fields", number, { type: "relationship" }, "access", "update"]
> = ({ req }) => req.user?.role === "management";

export const onCallRosterAccessRead: At<GlobalConfig, ["access", "read"]> = loggedIn;

export const onCallRosterAccessUpdate: At<GlobalConfig, ["access", "update"]> = ({ req }) =>
  ["management", "office-admin"].includes(String(req.user?.role));

export const onCallRosterShiftsNow = rowHook(
  ({ from, to }) => new Date(String(from)) <= TODAY && TODAY < new Date(String(to)),
);

export const onCallRosterShiftsShift = rowHook(
  ({ from, to }, req) => `${cairoText(from, req)} → ${cairoText(to, req)}`,
);

const keepConnections =
  (keep: (row: unknown) => boolean): FieldHook =>
  ({ siblingData }) =>
    (((siblingData as Row | undefined)?.connections as unknown[] | undefined) ?? []).filter(keep);

export const mailboxConnections = keepConnections((c) => MAILBOXES.includes(kindOf(c)));

export const channelConnections = keepConnections((c) => !MAILBOXES.includes(kindOf(c)));

export async function namesByRole(req: PayloadRequest): Promise<Map<string, string[]>> {
  const ctx = (req.context ??= {}) as { namesByRole?: Promise<Map<string, string[]>> };
  ctx.namesByRole ??= req.payload
    .find({ collection: "users" as never, depth: 0, pagination: false, sort: "name" } as never)
    .then(({ docs }) => {
      const by = new Map<string, string[]>();
      for (const u of docs as unknown as { role?: string; name?: string }[])
        if (u.role) by.set(u.role, [...(by.get(u.role) ?? []), String(u.name ?? "")]);
      return by;
    });
  return ctx.namesByRole;
}

export const permissionPeople: FieldHook = async ({ siblingData, req }) => {
  if (!req.user) return undefined;
  const role = String(siblingData?.role ?? "");
  const names = (await namesByRole(req)).get(role) ?? [];
  if (names.length) return names.join(", ");
  return role === "system" ? inLanguage(req, t("globals_index_permissions_matrix_people_after_read")) : undefined;
};
