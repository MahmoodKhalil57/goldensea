import type { WidgetHead, WidgetScope } from "saastemlycrm-design-system/contracts";
import { m } from "#i18n/messages.js";

export const campaignsHead = (_data: unknown, { user }: WidgetScope): WidgetHead => ({
  subhead: user.role === "management" ? m.page_growth_campaigns_can_send() : m.page_growth_campaigns_cannot_send(),
});
