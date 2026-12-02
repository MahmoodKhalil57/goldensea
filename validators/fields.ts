import { t } from "../lib/i18n.ts";
import { say } from "saastemlycrm-design-system/payload";
import { z } from "zod";

export const imo = z.string().regex(/^\d{7}$/, say(t("validators_fields_imo")));

export const unNumber = z.string().regex(/^UN\d{4}$/, say(t("validators_fields_un_number")));

export const clientHidden = z.literal(true, say(t("validators_fields_client_hidden")));
