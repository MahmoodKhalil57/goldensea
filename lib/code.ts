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
import * as frontend_actions_case_delivery from "../custom-ts-frontend/actions/case-delivery.ts";
import * as frontend_actions_case_order from "../custom-ts-frontend/actions/case-order.ts";
import * as frontend_actions_case_profit from "../custom-ts-frontend/actions/case-profit.ts";
import * as frontend_actions_cash from "../custom-ts-frontend/actions/cash.ts";
import * as frontend_actions_inbox_history from "../custom-ts-frontend/actions/inbox-history.ts";
import * as frontend_actions_inbox from "../custom-ts-frontend/actions/inbox.ts";
import * as frontend_actions_sourcing from "../custom-ts-frontend/actions/sourcing.ts";
import * as frontend_collections_cases from "../custom-ts-frontend/collections/cases.ts";
import * as frontend_collections_catalog from "../custom-ts-frontend/collections/catalog.ts";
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
import * as frontend_pages_automations from "../custom-ts-frontend/pages/automations.ts";
import * as frontend_pages_case_compare from "../custom-ts-frontend/pages/case-compare.ts";
import * as frontend_pages_case_delivery from "../custom-ts-frontend/pages/case-delivery.ts";
import * as frontend_pages_case_order from "../custom-ts-frontend/pages/case-order.ts";
import * as frontend_pages_case_overview from "../custom-ts-frontend/pages/case-overview.ts";
import * as frontend_pages_case_pricing from "../custom-ts-frontend/pages/case-pricing.ts";
import * as frontend_pages_case_profit from "../custom-ts-frontend/pages/case-profit.ts";
import * as frontend_pages_case_rfqs from "../custom-ts-frontend/pages/case-rfqs.ts";
import * as frontend_pages_cash from "../custom-ts-frontend/pages/cash.ts";
import * as frontend_pages_control_room from "../custom-ts-frontend/pages/control-room.ts";
import * as frontend_pages_growth from "../custom-ts-frontend/pages/growth.ts";
import * as frontend_pages_home from "../custom-ts-frontend/pages/home.ts";
import * as frontend_pages_inbox_history from "../custom-ts-frontend/pages/inbox-history.ts";
import * as frontend_pages_inbox from "../custom-ts-frontend/pages/inbox.ts";
import * as frontend_pages_project from "../custom-ts-frontend/pages/project.ts";
import * as frontend_pages_quote_preview from "../custom-ts-frontend/pages/quote-preview.ts";
import * as frontend_pages_roles from "../custom-ts-frontend/pages/roles.ts";
import * as frontend_pages_workflows from "../custom-ts-frontend/pages/workflows.ts";
import * as frontend_rules from "../custom-ts-frontend/rules.ts";
import * as frontend_widgets_breakdowns from "../custom-ts-frontend/widgets/breakdowns.ts";
import * as frontend_widgets_messages from "../custom-ts-frontend/widgets/messages.ts";
import * as frontend_widgets_queues from "../custom-ts-frontend/widgets/queues.ts";
import * as frontend_widgets_usage from "../custom-ts-frontend/widgets/usage.ts";
import * as frontend_widgets_visibility from "../custom-ts-frontend/widgets/visibility.ts";
import * as frontend_widgets_visuals from "../custom-ts-frontend/widgets/visuals.ts";
import * as lib_branding from "./branding.ts";
import * as lib_collections from "./collections.ts";
import * as lib_ds from "./ds.ts";
import * as lib_i18n from "./i18n.ts";
import * as lib_l10n from "./l10n.ts";
import * as lib_links from "./links.ts";
import * as lib_looks from "./looks.ts";
import * as lib_pages from "./pages.ts";
import * as lib_seed from "./seed.ts";
import * as transformers_intl from "../transformers/intl.ts";
import * as transformers_views_automations from "../transformers/views/automations.ts";
import * as transformers_views_case_overview from "../transformers/views/case-overview.ts";
import * as transformers_views_cash from "../transformers/views/cash.ts";
import * as transformers_views_commercial from "../transformers/views/commercial.ts";
import * as transformers_views_control_room from "../transformers/views/control-room.ts";
import * as transformers_views_growth from "../transformers/views/growth.ts";
import * as transformers_views_home from "../transformers/views/home.ts";
import * as transformers_views_inbox_history from "../transformers/views/inbox-history.ts";
import * as transformers_views_inbox from "../transformers/views/inbox.ts";
import * as transformers_views_integrations from "../transformers/views/integrations.ts";
import * as transformers_views_order_to_cash from "../transformers/views/order-to-cash.ts";
import * as transformers_views_profit from "../transformers/views/profit.ts";
import * as transformers_views_project from "../transformers/views/project.ts";
import * as transformers_views_roles from "../transformers/views/roles.ts";
import * as transformers_views_service from "../transformers/views/service.ts";
import * as transformers_views_sourcing from "../transformers/views/sourcing.ts";
import * as transformers_views_visuals from "../transformers/views/visuals.ts";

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
  "frontend.actions.case-delivery": frontend_actions_case_delivery,
  "frontend.actions.case-order": frontend_actions_case_order,
  "frontend.actions.case-profit": frontend_actions_case_profit,
  "frontend.actions.cash": frontend_actions_cash,
  "frontend.actions.inbox-history": frontend_actions_inbox_history,
  "frontend.actions.inbox": frontend_actions_inbox,
  "frontend.actions.sourcing": frontend_actions_sourcing,
  "frontend.collections.cases": frontend_collections_cases,
  "frontend.collections.catalog": frontend_collections_catalog,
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
  "frontend.pages.automations": frontend_pages_automations,
  "frontend.pages.case-compare": frontend_pages_case_compare,
  "frontend.pages.case-delivery": frontend_pages_case_delivery,
  "frontend.pages.case-order": frontend_pages_case_order,
  "frontend.pages.case-overview": frontend_pages_case_overview,
  "frontend.pages.case-pricing": frontend_pages_case_pricing,
  "frontend.pages.case-profit": frontend_pages_case_profit,
  "frontend.pages.case-rfqs": frontend_pages_case_rfqs,
  "frontend.pages.cash": frontend_pages_cash,
  "frontend.pages.control-room": frontend_pages_control_room,
  "frontend.pages.growth": frontend_pages_growth,
  "frontend.pages.home": frontend_pages_home,
  "frontend.pages.inbox-history": frontend_pages_inbox_history,
  "frontend.pages.inbox": frontend_pages_inbox,
  "frontend.pages.project": frontend_pages_project,
  "frontend.pages.quote-preview": frontend_pages_quote_preview,
  "frontend.pages.roles": frontend_pages_roles,
  "frontend.pages.workflows": frontend_pages_workflows,
  "frontend.rules": frontend_rules,
  "frontend.widgets.breakdowns": frontend_widgets_breakdowns,
  "frontend.widgets.messages": frontend_widgets_messages,
  "frontend.widgets.queues": frontend_widgets_queues,
  "frontend.widgets.usage": frontend_widgets_usage,
  "frontend.widgets.visibility": frontend_widgets_visibility,
  "frontend.widgets.visuals": frontend_widgets_visuals,
  "lib.branding": lib_branding,
  "lib.collections": lib_collections,
  "lib.ds": lib_ds,
  "lib.i18n": lib_i18n,
  "lib.l10n": lib_l10n,
  "lib.links": lib_links,
  "lib.looks": lib_looks,
  "lib.pages": lib_pages,
  "lib.seed": lib_seed,
  "transformers.intl": transformers_intl,
  "transformers.views.automations": transformers_views_automations,
  "transformers.views.case-overview": transformers_views_case_overview,
  "transformers.views.cash": transformers_views_cash,
  "transformers.views.commercial": transformers_views_commercial,
  "transformers.views.control-room": transformers_views_control_room,
  "transformers.views.growth": transformers_views_growth,
  "transformers.views.home": transformers_views_home,
  "transformers.views.inbox-history": transformers_views_inbox_history,
  "transformers.views.inbox": transformers_views_inbox,
  "transformers.views.integrations": transformers_views_integrations,
  "transformers.views.order-to-cash": transformers_views_order_to_cash,
  "transformers.views.profit": transformers_views_profit,
  "transformers.views.project": transformers_views_project,
  "transformers.views.roles": transformers_views_roles,
  "transformers.views.service": transformers_views_service,
  "transformers.views.sourcing": transformers_views_sourcing,
  "transformers.views.visuals": transformers_views_visuals,
});

export type Code = typeof code;
