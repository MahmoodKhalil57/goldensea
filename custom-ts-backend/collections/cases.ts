import { relativeDue } from "../../custom-ts-frontend/collections/cases.ts";
import { rowHook, computedHook, autoNumber, inLanguage, idOf, logActivity, scalar } from "../../lib/collections.ts";
import { t } from "../../lib/i18n.ts";
import type { CollectionConfig, PayloadRequest } from "payload";
import type { At } from "saastemlycrm-design-system/contracts";
import { bucketOf } from "../../custom-ts-frontend/rules.ts";
import { value } from "../../lib/values.ts";
import { type LineBucket } from "../../validators/shared.ts";

const STAGE_AR = value("payloadcms-config-backend/collections/cases.json", "STAGE_AR");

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

export const casesDue = computedHook((c, req) => relativeDue(c.deadline, req));

export const casesVesselPort = computedHook((c) => [scalar(c.vessel), scalar(c.port)].filter(Boolean).join(" · "));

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

export const casesLineNote = computedHook((c, req) => {
  const l = lineCounts(c);
  const of = inLanguage(req, t("collections_cases_cases_of", { total: l.total }));
  const blocked = l.blocked ? inLanguage(req, t("collections_cases_cases_blocked", { blocked: l.blocked })) : "";
  return l.total ? [of, blocked].filter(Boolean).join(" · ") : null;
});

export const casesFlag = computedHook((c) => (c.urgent === true ? "Urgent" : null));

export const casesCanReassign = computedHook((c, req) => mayReassign(c, req.user as Reader));

export const casesHandoverTeam = computedHook(async (c, req) =>
  (await desk(req))
    .filter((u) => u.id !== idOf(c.owner))
    .map((u) => ({
      label: `${scalar(u.name)}${u.id === idOf(c.backup) ? inLanguage(req, t("collections_cases_cases_20_label_2")) : ""}`,
      value: u.id,
    })),
);
