import { t } from "../payloadcms-config/i18n/index.ts";
import { say } from "saastemlycrm-design-system/payload";
import { z } from "zod";

export const imo = z.string().regex(/^\d{7}$/, say(t("validators_fields_imo")));

export const clientHidden = z.literal(true, say(t("validators_fields_client_hidden")));
