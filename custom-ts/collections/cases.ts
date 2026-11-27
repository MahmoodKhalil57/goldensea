import { bucketOf, STAGE_AR, type LineBucket } from "../../payloadcms-config/collections/cases.ts";
import {
  rowHook,
  computedHook,
  DAY,
  TODAY,
  autoNumber,
  inLanguage,
  idOf,
  logActivity,
  scalar,
} from "../../lib/collections.ts";
import { t } from "../../lib/i18n.ts";
import type { CollectionConfig, PayloadRequest } from "payload";
import type { At } from "saastemlycrm-design-system/contracts";

export function lineCounts(c: Record<string, unknown>) {
  const items = (c.items as { status?: string }[] | undefined) ?? [];
  if (items.length) {
    const count = (b: LineBucket) => items.filter((l) => bucketOf(l.status) === b).length;
    return {
      total: items.length,
      ready: count("ready"),
      waiting: count("waiting"),
      blocked: count("blocked"),
      noOffer: count("noOffer"),
      closed: count("closed"),
    };
  }
  const s = (c.lines as Record<string, number> | undefined) ?? {};
  const n = (k: string) => Number(s[k]) || 0;
  return {
    total: n("ready") + n("waiting") + n("blocked") + n("noOffer"),
    ready: n("ready"),
    waiting: n("waiting"),
    blocked: n("blocked"),
    noOffer: n("noOffer"),
    closed: 0,
  };
}

export const RISK_RANK: Record<string, number> = { danger: 0, warn: 1, info: 2, ok: 3, neutral: 4 };

const time = (d: Date) => d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "UTC" });

const arDays = (n: number) => (n === 1 ? "يوم واحد" : n === 2 ? "يومان" : n <= 10 ? `${n} أيام` : `${n} يومًا`);

export function relativeDue(iso: unknown, req?: { locale?: unknown }): string {
  if (typeof iso !== "string" || !iso) return "";
  const d = new Date(iso);
  const days = Math.floor(d.getTime() / DAY) - Math.floor(TODAY.getTime() / DAY);
  const say = (en: string, ar: string) => inLanguage(req, { en, ar });
  if (days === 0)
    return d < TODAY
      ? say(`overdue since ${time(d)}`, `متأخر منذ ${time(d)}`)
      : say(`today ${time(d)}`, `اليوم ${time(d)}`);
  if (days === 1) return say(`tomorrow ${time(d)}`, `غدًا ${time(d)}`);
  if (days > 1) return say(`in ${days} days`, `خلال ${arDays(days)}`);
  return say(`${-days} day${days === -1 ? "" : "s"} overdue`, `متأخر ${arDays(-days)}`);
}

export const REASSIGN_ROLES = ["management", "supply-chain"];

export const HANDOVER_ROLES = ["supply-chain", "sales", "operations", "management"];

export type Reader = { id?: unknown; role?: unknown } | null | undefined;

export const mayReassign = (c: Record<string, unknown>, user: Reader) =>
  !!user?.id && (REASSIGN_ROLES.includes(scalar(user.role)) || user.id === idOf(c.owner) || user.id === idOf(c.backup));

export async function desk(req: PayloadRequest): Promise<Record<string, unknown>[]> {
  const ctx = (req.context ??= {}) as { desk?: Promise<Record<string, unknown>[]> };
  ctx.desk ??= req.payload
    .find({ collection: "users", limit: 0, depth: 0, pagination: false } as never)
    .then((r) =>
      (r.docs as unknown as Record<string, unknown>[]).filter((u) => HANDOVER_ROLES.includes(scalar(u.role))),
    )
    .catch(() => []);
  return ctx.desk;
}

export const casesAccessRead: At<CollectionConfig, ["access", "read"]> = () => true;

export const casesAccessCreate: At<CollectionConfig, ["access", "create"]> = ({ req }) => Boolean(req.user);

export const casesAccessUpdate: At<CollectionConfig, ["access", "update"]> = ({ req }) => Boolean(req.user);

export const casesAccessDelete: At<CollectionConfig, ["access", "delete"]> = ({ req }) =>
  req.user?.role === "management";

export const casesBeforeChange: At<CollectionConfig, ["hooks", "beforeChange", number]> = ({ data, originalDoc }) => {
  if (data) data.riskRank = RISK_RANK[scalar(data.tone ?? originalDoc?.tone) || "info"] ?? 2;
  return data;
};

export const casesBeforeValidate: At<CollectionConfig, ["hooks", "beforeValidate", number]> = async (args) => {
  const { data } = args;
  const prefix = data?.caseType === "service" ? "GS-SVC-" : data?.caseType === "held" ? "GS-HLD-" : "GS-RFQ-";
  return autoNumber("cases", "caseId", prefix)(args);
};

export const casesAfterChange: At<CollectionConfig, ["hooks", "afterChange", number]> = async ({
  doc,
  previousDoc,
  operation,
  req,
}) => {
  if (req.context?.seed) return doc;
  if (operation === "create")
    await logActivity(req, {
      case: doc.id,
      text: t("collections_cases_cases_after_change_text", { caseId: doc.caseId }),
    });
  else {
    if (previousDoc?.stage !== doc.stage)
      await logActivity(req, {
        case: doc.id,
        text: {
          en: `Stage: ${previousDoc?.stage ?? "—"} → ${doc.stage}.`,
          ar: `المرحلة: ${STAGE_AR[previousDoc?.stage] ?? previousDoc?.stage ?? "—"} ← ${STAGE_AR[doc.stage] ?? doc.stage}.`,
        },
      });
    const prevOwner = typeof previousDoc?.owner === "object" ? previousDoc?.owner?.id : previousDoc?.owner;
    const owner = typeof doc.owner === "object" ? doc.owner?.id : doc.owner;
    if (prevOwner && prevOwner !== owner) {
      const user = await req.payload.findByID({ collection: "users", id: String(owner), depth: 0 }).catch(() => null);
      const name = typeof user?.name === "string" ? user.name : String(owner);
      const note = scalar(doc.handoverNote);
      await logActivity(req, {
        case: doc.id,
        text: { en: `Reassigned to ${name}. ${note}`.trim(), ar: `أُعيد الإسناد إلى ${name}. ${note}`.trim() },
      });
    }
  }
  return doc;
};

export const casesEndpointsIdSummary: At<CollectionConfig, ["endpoints", number, "handler"]> = async (req) => {
  const doc = await req.payload.findByID({
    locale: req.locale,
    collection: "cases",
    id: String(req.routeParams?.id),
    depth: 1,
  });
  const customer = typeof doc.customer === "object" && doc.customer ? doc.customer.name : doc.customer;
  return Response.json({
    id: doc.id,
    summary: `${doc.caseId} · ${customer} · ${doc.vessel}: ${doc.stage}. Next: ${doc.nextAction}.`,
  });
};

export const casesItemsAiRead = rowHook((l) =>
  typeof l.confidence === "number" ? Math.round(l.confidence * 100) : null,
);

export const casesClarificationsReply = rowHook((q) => scalar(q.answer) || "Waiting");

export const casesServiceCondition: At<
  CollectionConfig,
  ["fields", number, { type: "tabs" }, "tabs", number, "fields", number, { type: "group" }, "admin", "condition"]
> = (data) => data?.caseType === "service";

export const casesHeldCondition: At<
  CollectionConfig,
  ["fields", number, { type: "tabs" }, "tabs", number, "fields", number, { type: "group" }, "admin", "condition"]
> = (data) => data?.caseType === "held";

export const casesLostReasonCondition: At<
  CollectionConfig,
  ["fields", number, { type: "text" }, "admin", "condition"]
> = (data) => data?.stage === "Lost";

export const casesDue = computedHook((c, req) => relativeDue(c.deadline, req));

export const casesCondition = () => false;

export const casesVesselPort = computedHook((c) => [scalar(c.vessel), scalar(c.port)].filter(Boolean).join(" · "));

export const cases16Condition = () => false;

export const casesLineCount = computedHook((c) => {
  const l = lineCounts(c);
  return l.total
    ? {
        total: l.total,
        ready: l.ready,
        waiting: l.waiting,
        blocked: l.blocked,
        noOffer: l.noOffer,
        readyPct: Math.round((l.ready / l.total) * 100),
      }
    : null;
});

export const cases17Condition = () => false;

export const casesLineNote = computedHook((c, req) => {
  const l = lineCounts(c);
  const of = inLanguage(req, t("collections_cases_cases_of", { total: l.total }));
  const blocked = l.blocked ? inLanguage(req, t("collections_cases_cases_blocked", { blocked: l.blocked })) : "";
  return l.total ? [of, blocked].filter(Boolean).join(" · ") : null;
});

export const cases18Condition = () => false;

export const casesFlag = computedHook((c) => (c.urgent === true ? "Urgent" : null));

export const cases19Condition = () => false;

export const casesCanReassign = computedHook((c, req) => mayReassign(c, req.user as Reader));

export const cases20Condition = () => false;

export const casesHandoverTeam = computedHook(async (c, req) =>
  (await desk(req))
    .filter((u) => u.id !== idOf(c.owner))
    .map((u) => ({
      label: `${scalar(u.name)}${u.id === idOf(c.backup) ? inLanguage(req, t("collections_cases_cases_20_label_2")) : ""}`,
      value: u.id,
    })),
);
