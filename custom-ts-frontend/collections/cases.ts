import { DAY, TODAY, inLanguage } from "../../lib/collections.ts";
import type { CollectionConfig } from "payload";
import type { At } from "saastemlycrm-design-system/contracts";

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

export const casesCondition = () => false;

export const cases16Condition = () => false;

export const cases17Condition = () => false;

export const cases18Condition = () => false;

export const cases19Condition = () => false;

export const cases20Condition = () => false;

export const time = (d: Date) => d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "UTC" });

export const arDays = (n: number) => (n === 1 ? "يوم واحد" : n === 2 ? "يومان" : n <= 10 ? `${n} أيام` : `${n} يومًا`);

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
