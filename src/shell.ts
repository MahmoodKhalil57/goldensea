import { shell } from "saastemlycrm-design-system/payload";
import { management } from "./collections/shared.ts";

export const { collections: shellCollections, globals: shellGlobals } = shell({
  manage: management,
  people: { en: "Work", ar: "العمل" },
  kinds: [
    { value: "Approval", label: { en: "Approval", ar: "موافقة" }, tone: "warning" },
    { value: "Reply", label: { en: "Reply", ar: "رد" }, tone: "info" },
    { value: "Reminder", label: { en: "Reminder", ar: "تذكير" }, tone: "info" },
    { value: "Alert", label: { en: "Alert", ar: "تنبيه" }, tone: "error" },
    { value: "Payment", label: { en: "Payment", ar: "دفعة" }, tone: "success" },
    { value: "Update", label: { en: "Update", ar: "تحديث" } },
  ],
});
