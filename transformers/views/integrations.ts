import {
  formatNumber,
  view,
  viewWith,
  type KindData,
  type Tone,
  type WidgetScope,
} from "saastemlycrm-design-system/contracts";
import { z } from "zod";
import { IS_TEMP_MOCK, TempMockError } from "saastemlycrm-design-system/env";
import { m } from "../../payloadcms-config/i18n/paraglide/messages.js";
import * as link from "../../payloadcms-config/links.ts";
import { integrationsGlobal, integrationsView } from "../../validators/integrations.ts";
import { count, formatDate } from "../intl.ts";

export interface IntegrationsGlobal {
  emailImport?: Record<string, unknown>;
  migration?: MigrationPart[];
  backups?: Record<string, unknown>;
}

export interface MigrationPart {
  part?: string;
  inOdoo?: number;
  moved?: number;
  checked?: number;
  status?: string;
}

const pct = (n: number, of: number) => formatNumber(of ? Math.round((n / of) * 100) : 0, { unit: "pct", decimals: 0 });

export const migrationView = integrationsGlobal.pipe(
  z.transform(({ migration: parts = [] }): KindData<"gauges"> => {
    const sum = (k: "inOdoo" | "moved" | "checked") => parts.reduce((t, p) => t + (Number(p[k]) || 0), 0);
    const all = sum("inOdoo");
    const done = parts.filter((p) => p.status === "Done").length;
    const ready = parts.length > 0 && done === parts.length;
    return {
      items: [
        {
          label: m.integrations_moved_label(),
          value: sum("moved"),
          max: all || 1,
          valueText: pct(sum("moved"), all),
          note: m.integrations_moved_note({ n: all, moved: count(sum("moved")), all: count(all) }),
        },
        {
          label: m.integrations_checked_label(),
          value: sum("checked"),
          max: all || 1,
          valueText: pct(sum("checked"), all),
          note: m.integrations_checked_note({ n: sum("checked"), checked: count(sum("checked")) }),
        },
        {
          label: m.integrations_parts_label(),
          value: done,
          max: parts.length || 1,
          tone: ready ? "success" : undefined,
          valueText: m.integrations_parts_value({ done: count(done), total: count(parts.length) }),
          note: ready ? m.integrations_ready() : m.integrations_stays_on(),
        },
      ],
      note: m.integrations_migration_note(),
    };
  }),
);

export const migration = view("migration progress", migrationView);

export const str = (v: unknown) => (typeof v === "string" || typeof v === "number" ? String(v) : "");

export const figure = (v: unknown) => count(Number(v ?? 0));

export const languageOptions = () => [
  { label: "English", value: "en" },
  { label: m.integrations_lang_ar(), value: "ar" },
];

export const acknowledgementView = z.object({ data: integrationsView, scope: z.custom<WidgetScope>() }).pipe(
  z.transform(({ data: { ack: a }, scope: { params } }): KindData<"message"> => {
    const lang = params.lang === "ar" ? "ar" : "en";
    const t = a[lang];
    return {
      choice: {
        param: "lang",
        label: m.integrations_preview_language(),
        value: lang,
        options: [
          { value: "en", label: "English" },
          { value: "ar", label: "العربية" },
        ],
      },
      tags: [
        {
          label: m.integrations_ack_status({ status: a.status, version: a.version, approvedBy: a.approvedBy }),
          tone: "success",
        },
        { label: m.integrations_once_per_thread() },
        { label: m.integrations_never_internal() },
      ],
      meta: [m.integrations_ack_from({ from: a.from }), m.integrations_ack_to({ to: a.to })],
      subject: t.subject,
      body: t.body,
      dir: lang === "ar" ? "rtl" : "ltr",
      lang,
      note: m.integrations_ack_note(),
      actions: [{ label: m.integrations_all_templates(), href: link.global("message-templates") }],
    };
  }),
);

export const acknowledgement = viewWith("acknowledgement preview", acknowledgementView);

const importItem = (label: string, v: unknown, note: string, tone?: Tone) => ({
  label,
  value: tone ? { text: figure(v), tone, strong: true } : { text: figure(v), strong: true },
  note,
});

function scannedMailboxes(): string {
  if (IS_TEMP_MOCK) {
    return "sales@, purchasing@, Gmail";
  } else {
    throw new TempMockError(
      "the mailboxes the email-history import scanned, from the integrations global's connections, not a fixed list",
    );
  }
}

export const emailImportView = integrationsGlobal.pipe(
  z.transform(({ emailImport: i = {} }): KindData<"details"> => ({
    head: {
      subhead: m.integrations_import_days({ n: Number(i.days) || 0, days: str(i.days) }),
      tags: [{ label: str(i.status), tone: "info" }],
    },
    items: [
      importItem(m.integrations_emails_scanned(), i.scanned, scannedMailboxes()),
      importItem(m.integrations_rfq_threads(), i.rfqThreads, m.integrations_rfq_threads_note()),
      importItem(m.integrations_duplicates(), i.duplicates, m.integrations_duplicates_note()),
      importItem(m.integrations_exceptions(), i.exceptions, m.integrations_exceptions_note(), "warning"),
      importItem(m.integrations_confidential(), i.confidential, m.integrations_confidential_note(), "error"),
    ],
    note: m.integrations_import_note(),
    actions: [{ label: m.integrations_open_inbox_history(), href: "/inbox-history" }],
  })),
);

export const emailImport = view("email import", emailImportView);

export const languagesView = integrationsView.pipe(
  z.transform((d): KindData<"settings"> => {
    const call = (body: Record<string, unknown>) => ({ path: "/integrations/language", body });
    const options = languageOptions();
    const documentsIn = { en: m.integrations_documents_en, ar: m.integrations_documents_ar };
    return {
      note: [m.integrations_languages_note(), ...(d.canSettings ? [] : [m.integrations_settings_by_management()])].join(
        "\n",
      ),
      items: [
        {
          label: m.integrations_company_default(),
          value: d.language.default,
          options,
          disabled: !d.canSettings,
          call: call({ field: "default" }),
        },
        ...options.map((l) => ({
          label: documentsIn[l.value as "en" | "ar"](),
          value: d.language.documents.includes(l.value),
          disabled: !d.canSettings,
          call: call({ field: "documents", lang: l.value }),
        })),
        { label: m.integrations_your_language(), value: d.myLanguage, options, call: call({ field: "mine" }) },
      ],
    };
  }),
);

export const languages = view("languages", languagesView);

export const backupsView = z.object({ data: integrationsGlobal, scope: z.custom<WidgetScope>() }).pipe(
  z.transform(({ data: { backups: b = {} }, scope: { user } }): KindData<"details"> => {
    const management = user.role === "management";
    const when = (v: unknown) => (v ? formatDate(str(v)) : "—");
    return {
      layout: "inline",
      items: [
        { label: m.integrations_schedule(), value: str(b.schedule) },
        {
          label: m.integrations_copies(),
          value: m.integrations_copies_value({ locations: str(b.locations), days: str(b.retentionDays) }),
        },
        { label: m.integrations_last_backup(), value: when(b.lastBackupAt) },
        { label: m.integrations_restore_tested(), value: when(b.restoreTestedAt) },
        { label: m.integrations_staging_copy(), value: when(b.stagingRefreshedAt) },
      ],
      note: m.integrations_backups_note(),
      actions: [
        {
          label: m.integrations_refresh_staging(),
          call: { path: "/integrations/staging" },
          disabled: !management,
          reason: management ? undefined : m.integrations_refresh_staging_reason(),
          done: m.integrations_refresh_staging_done(),
        },
      ],
    };
  }),
);

export const backups = viewWith("backups", backupsView);
