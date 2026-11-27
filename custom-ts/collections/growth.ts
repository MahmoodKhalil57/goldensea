import * as fields from "../../validators/fields.ts";
import { SALES_RESULT_AR, TODAY_START } from "../../payloadcms-config/collections/growth.ts";
import { computedHook, inLanguage, related, scalar } from "../../lib/collections.ts";
import { t } from "../../lib/i18n.ts";
import { field } from "saastemlycrm-design-system/payload";
import type { CollectionConfig } from "payload";
import type { At } from "saastemlycrm-design-system/contracts";

export const day = (v: unknown, req?: { locale?: unknown }) =>
  typeof v === "string" && v
    ? new Date(v).toLocaleDateString(req?.locale === "ar" ? "ar-u-nu-latn" : "en-GB", {
        day: "numeric",
        month: "short",
        timeZone: "UTC",
      })
    : "";

export const opportunitiesBeforeChange: At<CollectionConfig, ["hooks", "beforeChange", number]> = ({ data }) => {
  data.noNextStep = !data.nextStep && data.stage !== "Closed" && data.stage !== "Active account";
  return data;
};

export const opportunitiesFleetImoValidate: At<
  CollectionConfig,
  [
    "fields",
    number,
    { type: "array" },
    "fields",
    number,
    { type: "row" },
    "fields",
    number,
    { type: "text" },
    "validate",
  ]
> = field(fields.imo);

export const opportunitiesStep = computedHook((o, req) => {
  if (o.noNextStep === true) return inLanguage(req, t("collections_growth_opportunities_13"));
  if (typeof o.nextStepDue !== "string" || !o.nextStepDue)
    return o.nextStep ? inLanguage(req, t("collections_growth_opportunities_13_2")) : null;
  const due = day(o.nextStepDue, req);
  return o.nextStepDue < TODAY_START ? inLanguage(req, t("collections_growth_opportunities", { due })) : due;
});

export const opportunitiesCondition = () => false;

export const opportunitiesBrief = computedHook(
  (o, req) => scalar(o.nextStep) || inLanguage(req, t("collections_growth_opportunities_14")),
);

export const opportunities15Condition = () => false;

export const opportunitiesLastOutcome = computedHook(async (o, req) => {
  const last = (o.outcomes as { at?: string; result?: string; note?: string; by?: unknown }[] | undefined)?.at(-1);
  if (!last) return null;
  const by = scalar((await related(req, "users", last.by))?.name);
  const result = scalar(last.result);
  const note = last.note ? ` — ${last.note}` : "";
  const when = [by, day(last.at, req)].filter(Boolean);
  return inLanguage(req, {
    en: `Last: ${result}${note} (${when.join(", ")})`,
    ar: `آخر نتيجة: ${SALES_RESULT_AR[result] ?? result}${note} (${when.join("، ")})`,
  });
});

export const vendorRegistrationsCondition = () => false;

export const vendorRegistrationsDates = computedHook(
  (r, req) =>
    [
      r.submittedAt && inLanguage(req, { en: `Submitted ${day(r.submittedAt)}`, ar: `قُدّم ${day(r.submittedAt, req)}` }),
      r.committeeDate &&
        inLanguage(req, { en: `Committee ${day(r.committeeDate)}`, ar: `اللجنة ${day(r.committeeDate, req)}` }),
      r.renewBy && inLanguage(req, { en: `Renew by ${day(r.renewBy)}`, ar: `التجديد قبل ${day(r.renewBy, req)}` }),
    ]
      .filter(Boolean)
      .join(" · ") || null,
);

export const vendorRegistrations8Condition = () => false;

export const vendorRegistrationsPaperwork = computedHook(
  (r, req) =>
    ((r.documents as { name?: string; status?: string }[] | undefined) ?? [])
      .map((d) => {
        const status = scalar(d.status) || "Missing";
        const flag = inLanguage(req, { en: status.toLowerCase(), ar: status === "Missing" ? "ناقص" : "منتهي" });
        return status === "Missing" || status === "Expired" ? `${scalar(d.name)} — ${flag}` : scalar(d.name);
      })
      .join(" · ") || null,
);

export const campaignsAccessRead: At<CollectionConfig, ["access", "read"]> = ({ req }) => Boolean(req.user);

export const campaignsAccessCreate: At<CollectionConfig, ["access", "create"]> = ({ req }) => Boolean(req.user);

export const campaignsAccessUpdate: At<CollectionConfig, ["access", "update"]> = ({ req }) => Boolean(req.user);

export const campaignsBeforeChange: At<CollectionConfig, ["hooks", "beforeChange", number]> = ({
  data,
  originalDoc,
  req,
}) => {
  const sending = ["Scheduled", "Sent"].includes(String(data.status)) && data.status !== originalDoc?.status;
  if (sending && req.user?.role !== "management" && !req.context?.seed)
    throw Object.assign(new Error("Only management can schedule or send campaigns."), {
      status: 403,
      name: "Forbidden",
    });
  if (sending && data.contentStatus !== "Approved")
    throw Object.assign(new Error("Content must be approved before sending."), { status: 400, name: "APIError" });
  return data;
};

export const campaignsCondition = () => false;

export const campaignsReach = computedHook((c, req) => {
  const n = Number(c.recipients) || 0;
  return [
    scalar(c.audience),
    inLanguage(req, t("collections_growth_campaigns", { n })),
    c.consentOnly !== false ? inLanguage(req, t("collections_growth_campaigns_7_2")) : "",
  ]
    .filter(Boolean)
    .join(" · ");
});

export const campaigns8Condition = () => false;

export const campaignsResults = computedHook((c, req) => {
  const s = (c.stats as { sent?: number; opened?: number; replied?: number } | undefined) ?? {};
  const [sent, opened, replied] = [Number(s.sent), Number(s.opened) || 0, Number(s.replied) || 0];
  return sent ? inLanguage(req, t("collections_growth_campaigns_2", { sent, opened, replied })) : null;
});
