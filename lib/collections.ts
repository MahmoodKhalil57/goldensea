import type { FieldHook, Access, CollectionConfig, PayloadRequest } from "payload";
import { IS_MOCK, IS_TEMP_MOCK, NotConnectedError, TempMockError } from "saastemlycrm-design-system/env";
import {
  anyone,
  asText,
  idOf,
  inLanguage,
  loggedIn,
  ruleError,
  scalar,
  words,
  type Words,
} from "saastemlycrm-design-system/payload";
import type { At } from "saastemlycrm-design-system/contracts";
import type shared from "../payloadcms-config-backend/collections/shared.json";

export { anyone, asText, idOf, inLanguage, loggedIn, ruleError, scalar, words, type Words };

export const choices = (values: readonly string[], ar: Record<string, string>) =>
  values.map((value) => {
    if (!ar[value]) throw new Error(`choices: no Arabic label for "${value}"`);
    return { value, label: { en: value, ar: ar[value] } };
  });

export const labelled = (ar: Record<string, string>) => choices(Object.keys(ar), ar);

export type Role = (typeof shared)["ROLES"]["with"][1][number];

type User = { id?: string; role?: string } | null | undefined;

const role = (req: PayloadRequest): string | undefined => (req.user as User)?.role;

export const hasRole =
  (...roles: Role[]): Access =>
  ({ req }) =>
    roles.includes(role(req) as Role);

export const management = hasRole("management");

export const isManagement = ({ req }: { req: PayloadRequest }) => role(req) === "management";

export const finance = hasRole("management", "finance-director", "operations");

export const costVisible = ({ req }: { req: PayloadRequest }) => Boolean(req.user) && role(req) !== "sales";

export const TODAY = demoToday();

function demoToday(): Date {
  if (IS_TEMP_MOCK) {
    return new Date("2026-11-17T09:30:00.000Z");
  } else {
    throw new TempMockError(
      'TODAY is the demo\'s fixed clock (17 Nov 2026 09:30 UTC): "today", "overdue" and $today in widget queries need the real clock, and the data\'s dates real ones',
    );
  }
}

export const DAY = 86_400_000;

export const daysSince = (iso: unknown) =>
  typeof iso === "string" && iso ? Math.floor((TODAY.getTime() - new Date(iso).getTime()) / DAY) : 0;

type ComputedRow = Record<string, unknown>;

export const hidden = () => false;

export const computedHook =
  (compute: (doc: ComputedRow, req: PayloadRequest) => unknown): FieldHook =>
  ({ data, req }) =>
    compute((data ?? {}) as ComputedRow, req);

export const rowHook =
  (compute: (row: ComputedRow, req: PayloadRequest) => unknown): FieldHook =>
  ({ siblingData, req }) =>
    compute((siblingData ?? {}) as ComputedRow, req);

export const computed = <F extends { admin?: object }, R extends `#${string}`>(field: F, ref: R) => ({
  ...field,
  virtual: true as const,
  admin: { readOnly: true, ...field.admin },
  hooks: { afterRead: [ref] },
});

export const rowComputed = <F extends { admin?: object }, R extends `#${string}`>(field: F, ref: R) => ({
  ...field,
  virtual: true as const,
  admin: { readOnly: true, condition: "#lib.collections.hidden" as const, ...field.admin },
  hooks: { afterRead: [ref] },
});

export const fromRow = <F extends { admin?: object }, R extends `#${string}`>(field: F, ref: R) => ({
  ...field,
  virtual: true as const,
  admin: { ...field.admin, readOnly: true },
  hooks: { afterRead: [ref] },
});

export interface FxRate {
  currency?: string;
  egpPerUnit?: number;
  date?: string;
  status?: string;
}

export const activeRate = <R extends FxRate>(rates: R[] | undefined, currency: string): R | undefined =>
  (rates ?? [])
    .filter((r) => r.currency === currency && r.status === "Active")
    .sort((a, b) => String(b.date ?? "").localeCompare(String(a.date ?? "")))[0];

export const activeRates = (rates: FxRate[] | undefined): Record<string, number> => {
  const out: Record<string, number> = {};
  for (const currency of new Set((rates ?? []).map((r) => r.currency).filter((c): c is string => Boolean(c)))) {
    const rate = activeRate(rates, currency);
    if (rate) out[currency] = Number(rate.egpPerUnit) || 1;
  }
  return out;
};

export async function fxRates(req: PayloadRequest): Promise<Record<string, number>> {
  const ctx = (req.context ??= {}) as { fx?: Promise<Record<string, number>> };
  ctx.fx ??= (async () => {
    const out: Record<string, number> = { EGP: 1, ...fallbackRates() };
    try {
      const g = (await req.payload.findGlobal({
        locale: req.locale,
        slug: "fx-rates" as never,
        depth: 0,
      } as never)) as { rates?: FxRate[] };
      Object.assign(out, activeRates(g.rates));
    } catch {}
    return out;
  })();
  return ctx.fx;
}

function fallbackRates(): Record<string, number> {
  if (IS_TEMP_MOCK) {
    return { USD: 48.6, EUR: 52.9 };
  } else {
    throw new TempMockError(
      "fxRates falls back to fixed USD/EGP 48.6 and EUR/EGP 52.9: a currency with no active approved rate needs a decided behaviour (refuse, or ask finance), not a hard-coded rate",
    );
  }
}

export async function related(
  req: PayloadRequest,
  collection: string,
  v: unknown,
): Promise<Record<string, unknown> | null> {
  if (v && typeof v === "object") return v as Record<string, unknown>;
  if (typeof v !== "string" || !v) return null;
  try {
    return (await req.payload.findByID({ collection: collection as never, id: v, depth: 0, req } as never)) as Record<
      string,
      unknown
    >;
  } catch {
    return null;
  }
}

export const autoNumber =
  (collection: string, field: string, prefix: string) =>
  async ({ data, operation, req }: { data?: Record<string, unknown>; operation: string; req: PayloadRequest }) => {
    if (operation !== "create" || !data || data[field]) return data;
    const { docs } = await req.payload.find({
      locale: req.locale,
      collection: collection as never,
      limit: 0,
      depth: 0,
    });
    const last = Math.max(
      0,
      ...docs.map((d) => {
        const v = scalar((d as Record<string, unknown>)[field]);
        return v.startsWith(prefix) ? Number(/\d+/.exec(v.slice(prefix.length))?.[0] ?? 0) : 0;
      }),
    );
    return { ...data, [field]: `${prefix}${String(last + 1).padStart(4, "0")}` };
  };

export async function logActivity(
  req: PayloadRequest,
  entry: { case?: string | null; kind?: "auto" | "human" | "alert"; text: Words; entity?: string },
) {
  try {
    await req.payload.create({
      collection: "activities" as never,
      locale: typeof entry.text === "string" ? "en" : "all",
      data: {
        case: entry.case ?? undefined,
        kind: entry.kind ?? (req.user ? "human" : "auto"),
        text: entry.text,
        entity: entry.entity,
        actor: (req.user as User)?.id ?? undefined,
        at: new Date().toISOString(),
      } as never,
      req,
    });
  } catch {}
}

export async function logAiCall(
  req: PayloadRequest,
  entry: {
    task: string;
    subject: string;
    case?: string | null;
    confidence?: number;
    values?: number;
    outcome?: string;
  },
) {
  try {
    await req.payload.create({
      collection: "ai-calls" as never,
      locale: "en",
      data: {
        at: new Date().toISOString(),
        task: entry.task,
        subject: entry.subject.slice(0, 200),
        case: entry.case ?? undefined,
        confidence: entry.confidence,
        values: entry.values,
        seconds: aiCallSeconds(),
        model: aiModel(),
        outcome: entry.outcome ?? "Applied automatically",
      } as never,
      req,
    });
  } catch {}
}

function aiModel(): string {
  if (IS_MOCK) {
    return "Demo stub (no live AI)";
  } else {
    throw new NotConnectedError("AI model: logAiCall records the model and version the real AI call answered with");
  }
}

function aiCallSeconds(): number {
  if (IS_TEMP_MOCK) {
    return 0.4;
  } else {
    throw new TempMockError("logAiCall records a fixed 0.4 s: the caller should pass the call's measured duration");
  }
}

export const deskAccessRead: At<CollectionConfig["access"], ["read"]> = anyone;

export const deskAccessCreate: At<CollectionConfig["access"], ["create"]> = loggedIn;

export const deskAccessUpdate: At<CollectionConfig["access"], ["update"]> = loggedIn;

export const financeAccessRead: At<CollectionConfig["access"], ["read"]> = loggedIn;
