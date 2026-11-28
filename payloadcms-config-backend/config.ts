import type { BackendConfig } from "saastemlycrm-design-system/contracts";
import type { Code } from "../lib/code.ts";
import type { FrontendCode } from "../lib/code-frontend.ts";
import { withLooks } from "../lib/looks.ts";
import { Cases } from "./collections/cases.ts";
import { Pricelists, Products, Stock, SupplierPrices } from "./collections/catalog.ts";
import { Approvals, CustomerPOs, Quotations } from "./collections/commercial.ts";
import { Customers, Media, Suppliers, Vessels } from "./collections/directory.ts";
import { Invoices, Payments } from "./collections/finance.ts";
import { Deliveries, PurchaseOrders, Receipts, SupplierBills } from "./collections/fulfilment.ts";
import { Campaigns, Opportunities, VendorRegistrations } from "./collections/growth.ts";
import { IntakeMessages, Offers, SupplierRfqs } from "./collections/sourcing.ts";
import { Users } from "./collections/users.ts";
import { Activities, AiCalls, IntegrationExceptions, Tasks } from "./collections/work.ts";
import { LOOKS } from "./collections/looks.ts";
import { endpoints } from "./endpoints/index.ts";
import { globals } from "./globals/index.ts";
import { shellCollections, shellGlobals } from "./shell.ts";

export const collections = withLooks(
  [
    Cases,
    Customers,
    Suppliers,
    Users,
    Media,
    IntakeMessages,
    SupplierRfqs,
    Offers,
    Quotations,
    Approvals,
    CustomerPOs,
    PurchaseOrders,
    SupplierBills,
    Receipts,
    Deliveries,
    Invoices,
    Payments,
    Vessels,
    Products,
    SupplierPrices,
    Pricelists,
    Stock,
    Tasks,
    Activities,
    IntegrationExceptions,
    AiCalls,
    Opportunities,
    VendorRegistrations,
    Campaigns,
  ],
  LOOKS,
);

const config: BackendConfig<Code, FrontendCode> = {
  localization: {
    locales: [
      { code: "en", label: "English" },
      { code: "ar", label: "العربية", rtl: true },
    ],
    defaultLocale: "en",
    fallback: true,
  },
  admin: { user: "users" },
  collections,
  globals,
  endpoints,
  builtIn: { collections: shellCollections, globals: shellGlobals },
};

export default config;
