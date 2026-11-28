import { IS_TEMP_MOCK, TempMockError } from "saastemlycrm-design-system/env";
import { dateFormat } from "../../transformers/intl.ts";
import type { BankChange, CashPayables } from "../../custom-ts-backend/endpoints/cash.ts";
import { m } from "#i18n/messages.js";

export const bankChanges = (d: CashPayables) => d.bankChanges;

export const bankChangeKey = (b: BankChange) => b.id;

export const bankChangeTitle = (b: BankChange) => b.title;

export const bankChangeSubhead = () => m.page_cash_bank_change_subhead();

export const bankRequests = (d: CashPayables) => d.bankChanges.filter((b) => b.request);

export const bankRequestKey = (b: BankChange) => `${b.id}-request`;

export const bankRequestTitle = (b: BankChange) => m.page_cash_requested_change({ supplier: b.supplierName });

export const demoDay = (): string => {
  if (IS_TEMP_MOCK) {
    return dateFormat({ weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(
      new Date("2026-11-17T09:30:00.000Z"),
    );
  } else {
    throw new TempMockError("the cash page's day: today, not the demo's Tue 17 Nov 2026");
  }
};
