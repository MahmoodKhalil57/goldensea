import { t } from "./i18n/index.ts";
import { shell } from "saastemlycrm-design-system/payload";
import { management } from "./collections/shared.ts";

export const { collections: shellCollections, globals: shellGlobals } = shell({
  manage: management,
  people: t("shell_people"),
  kinds: [
    { value: "Approval", label: t("shell_kinds_approval_label"), tone: "warning" },
    { value: "Reply", label: t("shell_kinds_reply_label"), tone: "info" },
    { value: "Reminder", label: t("shell_kinds_reminder_label"), tone: "info" },
    { value: "Alert", label: t("shell_kinds_alert_label"), tone: "error" },
    { value: "Payment", label: t("shell_kinds_payment_label"), tone: "success" },
    { value: "Update", label: t("shell_kinds_update_label") },
  ],
});
