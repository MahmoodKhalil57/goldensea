import {
  computedHook,
  DAY,
  TODAY,
  idOf,
  inLanguage,
  loggedIn,
  related,
  ruleError,
  scalar,
} from "../../lib/collections.ts";
import { t } from "../../lib/i18n.ts";
import type { CollectionConfig } from "payload";
import type { At } from "saastemlycrm-design-system/contracts";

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

export const KIND_LABEL: Record<string, { en: string; ar: string }> = {
  auto: t("collections_work_kind_label_auto"),
  human: t("collections_work_kind_label_human"),
  alert: t("collections_work_kind_label_alert"),
};

export const activitiesAccessRead: At<CollectionConfig, ["access", "read"]> = loggedIn;

export const activitiesAccessCreate: At<CollectionConfig, ["access", "create"]> = loggedIn;

export const activitiesAccessUpdate: At<CollectionConfig, ["access", "update"]> = () => false;

export const activitiesAtDefaultValue: At<
  CollectionConfig,
  ["fields", number, { type: "row" }, "fields", number, { type: "date" }, "defaultValue"]
> = () => new Date().toISOString();

export const activitiesCondition = () => false;

export const activitiesByline = computedHook(async (a, req) => {
  const kind = inLanguage(req, KIND_LABEL[scalar(a.kind)] ?? KIND_LABEL.auto!);
  const actor = a.actor ? scalar((await related(req, "users", a.actor))?.name) : "";
  const system = inLanguage(req, t("collections_work_activities_4_system"));
  const rule = a.rule ? inLanguage(req, t("collections_work_activities_rule", { rule: scalar(a.rule) })) : "";
  return [kind, actor || (a.kind === "human" ? "" : system), rule].filter(Boolean).join(" · ");
});

export const tasksBeforeChange: At<CollectionConfig, ["hooks", "beforeChange", number]> = async ({ data, req }) => {
  if (data.type !== "Customer follow-up" || !data.customer || data.internalOnly) return data;
  const c = (await req.payload
    .findByID({ collection: "customers", id: String(idOf(data.customer)), depth: 0 })
    .catch(() => null)) as { contactRule?: string } | null;
  if (c?.contactRule === "do-not-chase")
    throw ruleError("This customer must not be chased — create an internal reminder instead.");
  return data;
};

export const tasksWhen = computedHook((t, req) => (t.status === "Open" || !t.status ? dueLabel(t.due, req) : null));

export const tasksOutcomeCondition: At<
  CollectionConfig,
  ["fields", number, { type: "group" }, "admin", "condition"]
> = (data) => data?.status === "Done" || data?.status === "Skipped";

export const integrationExceptionsAccessRead: At<CollectionConfig, ["access", "read"]> = loggedIn;

export const integrationExceptionsAccessCreate: At<CollectionConfig, ["access", "create"]> = loggedIn;

export const integrationExceptionsAccessUpdate: At<CollectionConfig, ["access", "update"]> = loggedIn;

export const aiCallsAccessRead: At<CollectionConfig, ["access", "read"]> = loggedIn;

export const aiCallsAccessCreate: At<CollectionConfig, ["access", "create"]> = loggedIn;

export const aiCallsAccessDelete: At<CollectionConfig, ["access", "delete"]> = () => false;
