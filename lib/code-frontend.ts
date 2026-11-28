import { registry } from "saastemlycrm-design-system/contracts";
import * as frontend_collections_cases from "../custom-ts-frontend/collections/cases.ts";
import * as frontend_collections_commercial from "../custom-ts-frontend/collections/commercial.ts";
import * as frontend_collections_finance from "../custom-ts-frontend/collections/finance.ts";
import * as frontend_collections_fulfilment from "../custom-ts-frontend/collections/fulfilment.ts";
import * as frontend_collections_growth from "../custom-ts-frontend/collections/growth.ts";
import * as frontend_collections_sourcing from "../custom-ts-frontend/collections/sourcing.ts";
import * as frontend_collections_work from "../custom-ts-frontend/collections/work.ts";
import * as frontend_endpoints_control_room from "../custom-ts-frontend/endpoints/control-room.ts";
import * as frontend_endpoints_history from "../custom-ts-frontend/endpoints/history.ts";
import * as frontend_endpoints_home from "../custom-ts-frontend/endpoints/home.ts";
import * as frontend_endpoints_insights_shared from "../custom-ts-frontend/endpoints/insights-shared.ts";
import * as frontend_endpoints_service from "../custom-ts-frontend/endpoints/service.ts";
import * as frontend_endpoints_visuals from "../custom-ts-frontend/endpoints/visuals.ts";
import * as lib_collections from "./collections.ts";
import * as lib_i18n from "./i18n.ts";
import * as lib_l10n from "./l10n.ts";
import * as lib_looks from "./looks.ts";
import * as lib_pages from "./pages.ts";
import * as lib_seed from "./seed.ts";

export const code = registry({
  "frontend.collections.cases": frontend_collections_cases,
  "frontend.collections.commercial": frontend_collections_commercial,
  "frontend.collections.finance": frontend_collections_finance,
  "frontend.collections.fulfilment": frontend_collections_fulfilment,
  "frontend.collections.growth": frontend_collections_growth,
  "frontend.collections.sourcing": frontend_collections_sourcing,
  "frontend.collections.work": frontend_collections_work,
  "frontend.endpoints.control-room": frontend_endpoints_control_room,
  "frontend.endpoints.history": frontend_endpoints_history,
  "frontend.endpoints.home": frontend_endpoints_home,
  "frontend.endpoints.insights-shared": frontend_endpoints_insights_shared,
  "frontend.endpoints.service": frontend_endpoints_service,
  "frontend.endpoints.visuals": frontend_endpoints_visuals,
  "lib.collections": lib_collections,
  "lib.i18n": lib_i18n,
  "lib.l10n": lib_l10n,
  "lib.looks": lib_looks,
  "lib.pages": lib_pages,
  "lib.seed": lib_seed,
});

export type FrontendCode = typeof code;
