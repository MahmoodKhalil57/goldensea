import { t } from "../lib/i18n.ts";
import { say } from "saastemlycrm-design-system/payload";
import { z } from "zod";

export const imo = z.string().regex(/^\d{7}$/, say(t("validators_fields_imo")));

export const clientHidden = z.literal(true, say(t("validators_fields_client_hidden")));

export const website = z
  .string()
  .regex(
    /^https:\/\/(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}(?::\d{1,5})?(?:[/?#][^\s]*)?$/i,
    say(t("collections_directory_suppliers_0_0_website_invalid")),
  );
