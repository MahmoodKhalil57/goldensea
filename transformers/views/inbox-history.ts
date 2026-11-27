import { view } from "saastemlycrm-design-system/contracts";
import type { Cell, Figure, KindData, ViewHeader } from "saastemlycrm-design-system/contracts";
import { z } from "zod";
import { organise } from "../../payloadcms-config/actions/inbox-history.ts";
import { m } from "../../payloadcms-config/i18n/paraglide/messages.js";
import { historyPayload } from "../../validators/inbox-history.ts";
import { count, dateFormat, numberLocale } from "../intl.ts";

export { count };
export const dated = (v: string) =>
  v ? dateFormat({ day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(v)) : "";

export const named = (name: string, known: boolean): Cell => ({
  text: name,
  strong: true,
  tags: known ? undefined : [{ label: m.inbox_history_new_to_odoo(), tone: "primary" as const }],
});

export const totalsText = (t: { customers: number; vessels: number; suppliers: number }) =>
  m.inbox_history_totals({
    customers: t.customers,
    customersText: count(t.customers),
    vessels: t.vessels,
    vesselsText: count(t.vessels),
    suppliers: t.suppliers,
    suppliersText: count(t.suppliers),
  });

export const historyHeaderView = historyPayload.pipe(
  z.transform((d): ViewHeader => ({
    eyebrow: m.inbox_history_eyebrow(),
    heading: m.inbox_history_heading(),
    subtitle: m.inbox_history_subtitle(),
    tags: d.organised ? [{ label: m.inbox_history_organised(), tone: "success", icon: "success" }] : undefined,
    actions: d.organised ? undefined : [organise],
  })),
);
export const historyHeader = view("history header", historyHeaderView);

const steps = () => [
  m.inbox_history_step_connect(),
  m.inbox_history_step_scan(),
  m.inbox_history_step_dedup(),
  m.inbox_history_step_organise(),
  m.inbox_history_step_review(),
  m.inbox_history_approve(),
];

export const importProgressView = historyPayload.pipe(
  z.transform((d): KindData<"steps"> => ({
    note: d.approved
      ? m.inbox_history_status_approved({ by: d.approvedBy })
      : d.organised
        ? d.pending
          ? m.inbox_history_status_pending({ count: d.pending })
          : m.inbox_history_status_waiting()
        : m.inbox_history_status_dry_run(),
    current: d.approved ? 5 : d.organised ? (d.pending ? 4 : 5) : 3,
    items: steps().map((label) => ({ label })),
  })),
);
export const importProgress = view("import progress", importProgressView);

export const messagesPerYearView = historyPayload.pipe(
  z.transform((d): KindData<"chart"> => ({
    label: m.inbox_history_per_year(),
    chart: {
      kind: "bars",
      labels: d.perYear.labels,
      series: [{ name: m.inbox_history_messages(), values: d.perYear.values }],
      format: { unit: "count" },
    },
  })),
);
export const messagesPerYear = view("messages per year", messagesPerYearView);

export const dedupView = historyPayload.pipe(
  z.transform((d): KindData<"gauges"> => ({
    note: m.inbox_history_dedup_note(),
    items: d.dedup.map((x) => ({
      label: x.label,
      value: x.count,
      max: d.scanned,
      tone: "neutral",
      valueText: m.inbox_history_dedup_value({ count: count(x.count) }),
      a11y: m.inbox_history_dedup_a11y({ label: x.label, count: count(x.count) }),
    })),
  })),
);
export const dedup = view("history dedup", dedupView);

export const KEPT = ["Business messages kept"] as const;
export const keptFigureName = (key: (typeof KEPT)[number]): string =>
  ({ "Business messages kept": m.inbox_history_kept() })[key];
export const keptView = historyPayload.pipe(
  z.transform((d): Figure<(typeof KEPT)[number]>[] => [
    {
      key: "Business messages kept",
      label: m.inbox_history_kept(),
      value: count(d.kept),
      share: d.scanned
        ? { value: d.kept / d.scanned, text: m.inbox_history_kept_share({ scanned: count(d.scanned) }) }
        : undefined,
    },
  ]),
);
export const kept = view("messages kept", keptView);

export const importApprovalView = historyPayload.pipe(
  z.transform((d): KindData<"text"> => {
    const blocked = !d.organised
      ? m.inbox_history_organise_first()
      : d.pending
        ? m.inbox_history_pending_decision({ count: d.pending })
        : "";
    return {
      text: m.inbox_history_approval_text(),
      note: d.canApprove
        ? undefined
        : m.inbox_history_approval_waiting({
            approvers: d.approvers.join(numberLocale().startsWith("ar") ? "، " : ", ") || m.inbox_history_management(),
            blocked: blocked || m.inbox_history_approval_ready(),
          }),
      alerts: d.canApprove && blocked ? [{ tone: "warning", text: blocked }] : undefined,
      actions: d.canApprove
        ? [
            {
              label: m.inbox_history_approve(),
              icon: "check",
              main: true,
              disabled: Boolean(blocked),
              call: { path: "/inbox-history/approve" },
              confirm: {
                heading: m.inbox_history_confirm_heading(),
                text: m.inbox_history_confirm_text({
                  totals: totalsText(d.totals),
                  prices: count(d.totals.prices),
                  kept: count(d.kept),
                  decisions: d.review.length,
                }),
                label: m.inbox_history_approve(),
              },
              done: m.inbox_history_approve_done(),
            },
          ]
        : undefined,
    };
  }),
);
export const importApproval = view("import approval", importApprovalView);

export const importApprovedView = historyPayload.pipe(
  z.transform((d): KindData<"text"> => ({
    alerts: [{ tone: "success", text: m.inbox_history_approved_by({ by: d.approvedBy }) }],
    text: m.inbox_history_searchable({ totals: totalsText(d.totals), prices: count(d.totals.prices) }),
    actions: d.created.map((c) => ({
      label: m.inbox_history_created({ kind: c.kind, name: c.name }),
      href: c.href,
    })),
  })),
);
export const importApproved = view("import approved", importApprovedView);

export const organiseCall = (): KindData<"text"> => ({
  muted: true,
  text: m.inbox_history_organise_text(),
  note: m.inbox_history_organise_note(),
  actions: [organise],
});

export const importNextView = historyPayload.pipe(
  z.transform((d): KindData<"text"> =>
    d.approved ? importApproved(d) : d.organised ? importApproval(d) : organiseCall(),
  ),
);
export const importNext = view("import next step", importNextView);

export const mailboxesView = historyPayload.pipe(
  z.transform((d): KindData<"table"> => ({
    head: { tags: [{ label: m.inbox_history_scanned({ count: count(d.scanned) }) }] },
    note: m.inbox_history_mailboxes_note(),
    columns: [
      { key: "mailbox", label: m.inbox_history_col_mailbox() },
      { key: "provider", label: m.inbox_history_col_source() },
      { key: "years", label: m.inbox_history_col_years() },
      { key: "emails", label: m.inbox_history_messages(), align: "end" },
      { key: "attachments", label: m.inbox_history_col_attachments(), align: "end" },
    ],
    rows: d.mailboxes.map((b) => ({
      mailbox: { text: b.mailbox, strong: true },
      provider: { text: b.provider, tag: true },
      years: `${b.from}–${b.to}`,
      emails: count(b.emails),
      attachments: count(b.attachments),
    })),
  })),
);
export const mailboxes = view("history mailboxes", mailboxesView);

export const FOUND_TOTALS = ["Customers", "Vessels", "Suppliers", "Dated prices"] as const;
export const foundFigureName = (key: (typeof FOUND_TOTALS)[number]): string =>
  ({
    Customers: m.inbox_history_customers(),
    Vessels: m.inbox_history_vessels(),
    Suppliers: m.inbox_history_suppliers(),
    "Dated prices": m.inbox_history_dated_prices(),
  })[key];
export const foundTotalsView = historyPayload.pipe(
  z.transform((d): Figure<(typeof FOUND_TOTALS)[number]>[] =>
    d.organised
      ? [
          {
            key: "Customers",
            label: m.inbox_history_customers(),
            value: count(d.totals.customers),
            note: m.inbox_history_customers_note(),
          },
          {
            key: "Vessels",
            label: m.inbox_history_vessels(),
            value: count(d.totals.vessels),
            note: m.inbox_history_vessels_note(),
          },
          {
            key: "Suppliers",
            label: m.inbox_history_suppliers(),
            value: count(d.totals.suppliers),
            note: m.inbox_history_suppliers_note(),
          },
          {
            key: "Dated prices",
            label: m.inbox_history_dated_prices(),
            value: count(d.totals.prices),
            note: m.inbox_history_prices_note({ count: count(d.totals.pricesWithoutPo) }),
          },
        ]
      : [],
  ),
);
export const foundTotals = view("found totals", foundTotalsView);

export const foundCustomersView = historyPayload.pipe(
  z.transform((d): KindData<"table"> => ({
    note: m.inbox_history_customers_found({ count: count(d.totals.customers) }),
    columns: [
      { key: "name", label: m.inbox_history_col_customer() },
      { key: "country", label: m.inbox_history_col_country() },
      { key: "years", label: m.inbox_history_col_years() },
      { key: "rfqs", label: m.inbox_history_col_rfqs() },
      { key: "vessels", label: m.inbox_history_vessels() },
    ],
    rows: d.customers.map((c) => ({
      name: named(c.name, c.known),
      country: c.country,
      years: c.years,
      rfqs: c.rfqs,
      vessels: c.vessels,
    })),
  })),
);
export const foundCustomers = view("found customers", foundCustomersView);

export const foundVesselsView = historyPayload.pipe(
  z.transform((d): KindData<"table"> => ({
    note: m.inbox_history_vessels_found({ count: count(d.totals.vessels) }),
    columns: [
      { key: "name", label: m.inbox_history_col_vessel() },
      { key: "imo", label: m.inbox_history_col_imo() },
      { key: "fleet", label: m.inbox_history_col_fleet() },
      { key: "ports", label: m.inbox_history_col_ports() },
      { key: "calls", label: m.inbox_history_col_calls() },
    ],
    rows: d.vessels.map((v) => ({
      name: named(v.name, v.known),
      imo: { text: v.imo, mono: true },
      fleet: v.fleet,
      ports: v.ports,
      calls: v.calls,
    })),
  })),
);
export const foundVessels = view("found vessels", foundVesselsView);

export const foundSuppliersView = historyPayload.pipe(
  z.transform((d): KindData<"table"> => ({
    note: m.inbox_history_suppliers_found({ count: count(d.totals.suppliers) }),
    columns: [
      { key: "name", label: m.inbox_history_col_supplier() },
      { key: "categories", label: m.inbox_history_col_categories() },
      { key: "quoted", label: m.inbox_history_col_quoted() },
      { key: "ordered", label: m.inbox_history_ordered() },
    ],
    rows: d.suppliers.map((s) => ({
      name: named(s.name, s.known),
      categories: s.categories,
      quoted: count(s.quoted),
      ordered: count(s.ordered),
    })),
  })),
);
export const foundSuppliers = view("found suppliers", foundSuppliersView);

export const foundPricesView = historyPayload.pipe(
  z.transform((d): KindData<"table"> => ({
    note: m.inbox_history_prices_found({ count: count(d.totals.prices) }),
    columns: [
      { key: "item", label: m.inbox_history_col_item() },
      { key: "supplier", label: m.inbox_history_col_supplier() },
      { key: "price", label: m.inbox_history_col_price() },
      { key: "quotedAt", label: m.inbox_history_col_quoted_at() },
      { key: "ordered", label: m.inbox_history_col_po() },
    ],
    rows: d.prices.map((p) => ({
      item: { text: p.item, strong: true },
      supplier: p.supplier,
      price:
        d.canSeePrices && typeof p.price === "number"
          ? m.inbox_history_price({
              price: m.index_money({ currency: p.currency, amount: count(p.price) }),
              per: p.per,
            })
          : { text: m.inbox_history_price_hidden(), tone: "neutral" },
      quotedAt: dated(String(p.quotedAt)),
      ordered: p.ordered
        ? { text: m.inbox_history_ordered(), tone: "success", tag: true }
        : { text: m.inbox_history_no_po(), tag: true },
    })),
  })),
);
export const foundPrices = view("found prices", foundPricesView);
