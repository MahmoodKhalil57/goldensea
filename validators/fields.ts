import { t } from "../lib/i18n.ts";
import { say } from "saastemlycrm-design-system/payload";
import { z } from "zod";

export const imo = z.string().regex(/^\d{7}$/, say(t("validators_fields_imo")));

export const callSign = z.string().regex(/^[A-Z0-9]{4,7}$/, say(t("validators_fields_call_sign")));

export const clientHidden = z.literal(true, say(t("validators_fields_client_hidden")));
