import { registry } from "saastemlycrm-design-system/contracts";
import * as backend_collections_cases from "../custom-ts-backend/collections/cases.ts";
import * as backend_collections_catalog from "../custom-ts-backend/collections/catalog.ts";
import * as backend_collections_commercial from "../custom-ts-backend/collections/commercial.ts";
import * as backend_collections_directory from "../custom-ts-backend/collections/directory.ts";
import * as backend_collections_finance from "../custom-ts-backend/collections/finance.ts";
import * as backend_collections_fulfilment from "../custom-ts-backend/collections/fulfilment.ts";
import * as backend_collections_growth from "../custom-ts-backend/collections/growth.ts";
import * as backend_collections_sourcing from "../custom-ts-backend/collections/sourcing.ts";
import * as backend_collections_users from "../custom-ts-backend/collections/users.ts";
import * as backend_collections_work from "../custom-ts-backend/collections/work.ts";
import * as backend_endpoints_assistant from "../custom-ts-backend/endpoints/assistant.ts";
import * as backend_endpoints_cash from "../custom-ts-backend/endpoints/cash.ts";
import * as backend_endpoints_commercial from "../custom-ts-backend/endpoints/commercial.ts";
import * as backend_endpoints_forward from "../custom-ts-backend/endpoints/forward.ts";
import * as backend_endpoints_growth_crm from "../custom-ts-backend/endpoints/growth-crm.ts";
import * as backend_endpoints_operations from "../custom-ts-backend/endpoints/operations.ts";
import * as backend_endpoints_order_to_cash from "../custom-ts-backend/endpoints/order-to-cash.ts";
import * as backend_endpoints_platform_ar from "../custom-ts-backend/endpoints/platform-ar.ts";
import * as backend_endpoints_platform from "../custom-ts-backend/endpoints/platform.ts";
import * as backend_endpoints_profit from "../custom-ts-backend/endpoints/profit.ts";
import * as backend_endpoints_quotations from "../custom-ts-backend/endpoints/quotations.ts";
import * as backend_endpoints_sourcing_ar from "../custom-ts-backend/endpoints/sourcing-ar.ts";
import * as backend_endpoints_sourcing from "../custom-ts-backend/endpoints/sourcing.ts";
import * as backend_globals_dashboard from "../custom-ts-backend/globals/dashboard.ts";
import * as backend_globals_index from "../custom-ts-backend/globals/index.ts";
import * as backend_machines from "../custom-ts-backend/machines.ts";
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
  "backend.collections.cases": backend_collections_cases,
  "backend.collections.catalog": backend_collections_catalog,
  "backend.collections.commercial": backend_collections_commercial,
  "backend.collections.directory": backend_collections_directory,
  "backend.collections.finance": backend_collections_finance,
  "backend.collections.fulfilment": backend_collections_fulfilment,
  "backend.collections.growth": backend_collections_growth,
  "backend.collections.sourcing": backend_collections_sourcing,
  "backend.collections.users": backend_collections_users,
  "backend.collections.work": backend_collections_work,
  "backend.endpoints.assistant": backend_endpoints_assistant,
  "backend.endpoints.cash": backend_endpoints_cash,
  "backend.endpoints.commercial": backend_endpoints_commercial,
  "backend.endpoints.forward": backend_endpoints_forward,
  "backend.endpoints.growth-crm": backend_endpoints_growth_crm,
  "backend.endpoints.operations": backend_endpoints_operations,
  "backend.endpoints.order-to-cash": backend_endpoints_order_to_cash,
  "backend.endpoints.platform-ar": backend_endpoints_platform_ar,
  "backend.endpoints.platform": backend_endpoints_platform,
  "backend.endpoints.profit": backend_endpoints_profit,
  "backend.endpoints.quotations": backend_endpoints_quotations,
  "backend.endpoints.sourcing-ar": backend_endpoints_sourcing_ar,
  "backend.endpoints.sourcing": backend_endpoints_sourcing,
  "backend.globals.dashboard": backend_globals_dashboard,
  "backend.globals.index": backend_globals_index,
  "backend.machines": backend_machines,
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

export type Code = typeof code;
