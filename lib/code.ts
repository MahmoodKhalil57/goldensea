import { registry } from "saastemlycrm-design-system/contracts";
import * as collections_cases from "../custom-ts/collections/cases.ts";
import * as collections_catalog from "../custom-ts/collections/catalog.ts";
import * as collections_commercial from "../custom-ts/collections/commercial.ts";
import * as collections_directory from "../custom-ts/collections/directory.ts";
import * as collections_finance from "../custom-ts/collections/finance.ts";
import * as collections_fulfilment from "../custom-ts/collections/fulfilment.ts";
import * as collections_growth from "../custom-ts/collections/growth.ts";
import * as collections_sourcing from "../custom-ts/collections/sourcing.ts";
import * as collections_users from "../custom-ts/collections/users.ts";
import * as collections_work from "../custom-ts/collections/work.ts";
import * as endpoints_assistant from "../custom-ts/endpoints/assistant.ts";
import * as endpoints_cash from "../custom-ts/endpoints/cash.ts";
import * as endpoints_commercial from "../custom-ts/endpoints/commercial.ts";
import * as endpoints_control_room from "../custom-ts/endpoints/control-room.ts";
import * as endpoints_forward from "../custom-ts/endpoints/forward.ts";
import * as endpoints_growth_crm from "../custom-ts/endpoints/growth-crm.ts";
import * as endpoints_history from "../custom-ts/endpoints/history.ts";
import * as endpoints_home from "../custom-ts/endpoints/home.ts";
import * as endpoints_insights_shared from "../custom-ts/endpoints/insights-shared.ts";
import * as endpoints_operations from "../custom-ts/endpoints/operations.ts";
import * as endpoints_order_to_cash from "../custom-ts/endpoints/order-to-cash.ts";
import * as endpoints_platform_ar from "../custom-ts/endpoints/platform-ar.ts";
import * as endpoints_platform from "../custom-ts/endpoints/platform.ts";
import * as endpoints_profit from "../custom-ts/endpoints/profit.ts";
import * as endpoints_quotations from "../custom-ts/endpoints/quotations.ts";
import * as endpoints_service from "../custom-ts/endpoints/service.ts";
import * as endpoints_sourcing_ar from "../custom-ts/endpoints/sourcing-ar.ts";
import * as endpoints_sourcing from "../custom-ts/endpoints/sourcing.ts";
import * as endpoints_visuals from "../custom-ts/endpoints/visuals.ts";
import * as globals_dashboard from "../custom-ts/globals/dashboard.ts";
import * as globals_index from "../custom-ts/globals/index.ts";
import * as machines from "../custom-ts/machines.ts";
import * as lib_collections from "./collections.ts";
import * as lib_i18n from "./i18n.ts";
import * as lib_looks from "./looks.ts";
import * as lib_pages from "./pages.ts";
import * as lib_seed from "./seed.ts";

export const code = registry({
  "collections.cases": collections_cases,
  "collections.catalog": collections_catalog,
  "collections.commercial": collections_commercial,
  "collections.directory": collections_directory,
  "collections.finance": collections_finance,
  "collections.fulfilment": collections_fulfilment,
  "collections.growth": collections_growth,
  "collections.sourcing": collections_sourcing,
  "collections.users": collections_users,
  "collections.work": collections_work,
  "endpoints.assistant": endpoints_assistant,
  "endpoints.cash": endpoints_cash,
  "endpoints.commercial": endpoints_commercial,
  "endpoints.control-room": endpoints_control_room,
  "endpoints.forward": endpoints_forward,
  "endpoints.growth-crm": endpoints_growth_crm,
  "endpoints.history": endpoints_history,
  "endpoints.home": endpoints_home,
  "endpoints.insights-shared": endpoints_insights_shared,
  "endpoints.operations": endpoints_operations,
  "endpoints.order-to-cash": endpoints_order_to_cash,
  "endpoints.platform-ar": endpoints_platform_ar,
  "endpoints.platform": endpoints_platform,
  "endpoints.profit": endpoints_profit,
  "endpoints.quotations": endpoints_quotations,
  "endpoints.service": endpoints_service,
  "endpoints.sourcing-ar": endpoints_sourcing_ar,
  "endpoints.sourcing": endpoints_sourcing,
  "endpoints.visuals": endpoints_visuals,
  "globals.dashboard": globals_dashboard,
  "globals.index": globals_index,
  machines: machines,
  "lib.collections": lib_collections,
  "lib.i18n": lib_i18n,
  "lib.looks": lib_looks,
  "lib.pages": lib_pages,
  "lib.seed": lib_seed,
});

export type Code = typeof code;
