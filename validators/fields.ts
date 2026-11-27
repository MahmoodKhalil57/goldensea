import { say } from "saastemlycrm-design-system/payload";
import { z } from "zod";

export const imo = z
  .string()
  .regex(/^\d{7}$/, say({ en: "IMO numbers have 7 digits.", ar: "أرقام IMO مكوّنة من 7 أرقام." }));

export const clientHidden = z.literal(
  true,
  say({
    en: "Supplier RFQs never carry the client's identity.",
    ar: "طلبات العروض المرسلة للموردين لا تحمل هوية العميل أبدًا.",
  }),
);
