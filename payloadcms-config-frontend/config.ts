import branding from "../base-seed/globals/branding.json";
import { wordsOf } from "../lib/i18n.ts";
import type { FrontendConfig } from "saastemlycrm-design-system/contracts";
import type { FrontendCode } from "../lib/code-frontend.ts";
import { t } from "../lib/i18n.ts";
import { aside } from "./pages/aside.ts";
import { TODAY, words } from "../lib/collections.ts";
import { cashPage } from "./pages/cash.ts";
import { controlRoom } from "./pages/control-room.ts";
import { homePage } from "./pages/home.ts";
import { inboxHistoryPage } from "./pages/inbox-history.ts";
import { inboxPage } from "./pages/inbox.ts";
import { approvalsPage } from "./pages/approvals.ts";
import { automationsPage } from "./pages/automations.ts";
import { growthPage } from "./pages/growth.ts";
import { integrationsPage } from "./pages/integrations.ts";
import { projectPage } from "./pages/project.ts";
import { usagePage } from "./pages/usage.ts";
import { valuePage } from "./pages/value.ts";
import { workflowsPage } from "./pages/workflows.ts";
import { rolesPage } from "./pages/roles.ts";
import { LIST_PAGES } from "./pages/records.ts";
import { sourcingPipeline } from "./pages.ts";
import { pages } from "../lib/pages.ts";
import { collections } from "../payloadcms-config-backend/config.ts";
import { globals } from "../payloadcms-config-backend/globals/index.ts";
import { shellCollections, shellGlobals } from "../payloadcms-config-backend/shell.ts";
import { endpoints } from "./endpoints/index.ts";

const config: FrontendConfig<FrontendCode> = {
  admin: {
    custom: {
      today: TODAY.toISOString(),
      nav: {
        groups: [
          {
            label: words(t("config_custom_nav_groups_0_label")),
            icon: "inbox",
            section: words(t("config_custom_nav_groups_0_section")),
          },
          {
            label: words(t("config_custom_nav_groups_1_label")),
            icon: "briefcase",
            section: words(t("config_custom_nav_groups_1_section")),
          },
          {
            label: words(t("config_custom_nav_groups_2_label")),
            icon: "truck",
            section: words(t("config_custom_nav_groups_2_section")),
          },
          {
            label: words(t("config_custom_nav_groups_3_label")),
            icon: "banknotes",
            section: words(t("config_custom_nav_groups_3_section")),
          },
          {
            label: words(t("config_custom_nav_groups_4_label")),
            icon: "chart",
            section: words(t("config_custom_nav_groups_4_section")),
          },
          {
            label: words(t("config_custom_nav_groups_5_label")),
            icon: "trending-up",
            section: words(t("config_custom_nav_groups_5_section")),
          },
          {
            label: words(t("config_custom_nav_groups_6_label")),
            icon: "clipboard",
            section: words(t("config_custom_nav_groups_6_section")),
          },
          {
            label: words(t("config_custom_nav_groups_7_label")),
            icon: "users",
            section: words(t("config_custom_nav_groups_7_section")),
          },
          {
            label: words(t("config_custom_nav_groups_8_label")),
            icon: "cube",
            section: words(t("config_custom_nav_groups_8_section")),
          },
          {
            label: words(t("config_custom_nav_groups_9_label")),
            icon: "user",
            section: words(t("config_custom_nav_groups_9_section")),
          },
          {
            label: words(t("config_custom_nav_groups_10_label")),
            icon: "settings",
            section: words(t("config_custom_nav_groups_10_section")),
          },
        ],
      },
      aside,
      search: {
        synonyms: [
          wordsOf("search_synonyms_1"),
          wordsOf("search_synonyms_2"),
          wordsOf("search_synonyms_3"),
          wordsOf("search_synonyms_4"),
          wordsOf("search_synonyms_5"),
          wordsOf("search_synonyms_6"),
          wordsOf("search_synonyms_7"),
          wordsOf("search_synonyms_8"),
          wordsOf("search_synonyms_9"),
          wordsOf("search_synonyms_10"),
          wordsOf("search_synonyms_11"),
          wordsOf("search_synonyms_12"),
        ],
      },
      statusWords: {
        neutral: wordsOf("status_words_neutral"),
        error: wordsOf("status_words_error"),
        warning: wordsOf("status_words_warning"),
        info: wordsOf("status_words_info"),
        success: wordsOf("status_words_success"),
      },
    },
    meta: { titleSuffix: `· ${branding.name}` },
    components: {
      views: {
        dashboard: { Component: homePage, path: "/" },
        inbox: {
          Component: inboxPage,
          path: "/inbox",
          meta: {
            title: words(t("config_components_views_inbox_meta_title")),
            description: words(t("config_components_views_inbox_meta_description")),
          },
          nav: {
            group: words(t("config_components_views_inbox_nav_group")),
            label: words(t("config_components_views_inbox_nav_label")),
          },
        },
        history: {
          Component: inboxHistoryPage,
          path: "/inbox-history",
          meta: {
            title: words(t("config_components_views_history_meta_title")),
            description: words(t("config_components_views_history_meta_description")),
          },
          nav: {
            group: words(t("config_components_views_history_nav_group")),
            label: words(t("config_components_views_history_nav_label")),
          },
        },
        approvals: {
          Component: approvalsPage,
          path: "/approvals",
          meta: {
            title: words(t("config_components_views_approvals_meta_title")),
            description: words(t("config_components_views_approvals_meta_description")),
          },
          nav: {
            group: words(t("config_components_views_approvals_nav_group")),
            label: words(t("config_components_views_approvals_nav_label")),
          },
        },
        cash: {
          Component: cashPage,
          path: "/cash",
          meta: {
            title: words(t("config_components_views_cash_meta_title")),
            description: words(t("config_components_views_cash_meta_description")),
          },
          nav: {
            group: words(t("config_components_views_cash_nav_group")),
            label: words(t("config_components_views_cash_nav_label")),
          },
        },
        controlRoom: {
          Component: controlRoom,
          path: "/control-room",
          meta: {
            title: words(t("config_components_views_control_room_meta_title")),
            description: words(t("config_components_views_control_room_meta_description")),
          },
          nav: {
            group: words(t("config_components_views_control_room_nav_group")),
            label: words(t("config_components_views_control_room_nav_label")),
          },
        },
        growth: {
          Component: growthPage,
          path: "/growth",
          meta: {
            title: words(t("config_components_views_growth_meta_title")),
            description: words(t("config_components_views_growth_meta_description")),
          },
          nav: {
            group: words(t("config_components_views_growth_nav_group")),
            label: words(t("config_components_views_growth_nav_label")),
          },
        },
        automations: {
          Component: automationsPage,
          path: "/automations",
          meta: {
            title: words(t("config_components_views_automations_meta_title")),
            description: words(t("config_components_views_automations_meta_description")),
          },
          nav: {
            group: words(t("config_components_views_automations_nav_group")),
            label: words(t("config_components_views_automations_nav_label")),
          },
        },
        roles: {
          Component: rolesPage,
          path: "/roles",
          meta: {
            title: words(t("config_components_views_roles_meta_title")),
            description: words(t("config_components_views_roles_meta_description")),
          },
          nav: {
            group: words(t("config_components_views_roles_nav_group")),
            label: words(t("config_components_views_roles_nav_label")),
          },
        },
        integrations: {
          Component: integrationsPage,
          path: "/integrations",
          meta: {
            title: words(t("config_components_views_integrations_meta_title")),
            description: words(t("config_components_views_integrations_meta_description")),
          },
          nav: {
            group: words(t("config_components_views_integrations_nav_group")),
            label: words(t("config_components_views_integrations_nav_label")),
          },
        },
        project: {
          Component: projectPage,
          path: "/project",
          meta: {
            title: words(t("config_components_views_project_meta_title")),
            description: words(t("config_components_views_project_meta_description")),
          },
          nav: {
            group: words(t("config_components_views_project_nav_group")),
            label: words(t("config_components_views_project_nav_label")),
          },
        },
        value: {
          Component: valuePage,
          path: "/value",
          meta: {
            title: words(t("config_components_views_value_meta_title")),
            description: words(t("config_components_views_value_meta_description")),
          },
          nav: {
            group: words(t("config_components_views_value_nav_group")),
            label: words(t("config_components_views_value_nav_label")),
          },
        },
        usage: {
          Component: usagePage,
          path: "/usage",
          meta: {
            title: words(t("config_components_views_usage_meta_title")),
            description: words(t("config_components_views_usage_meta_description")),
          },
          nav: {
            group: words(t("config_components_views_usage_nav_group")),
            label: words(t("config_components_views_usage_nav_label")),
          },
        },
        workflows: {
          Component: workflowsPage,
          path: "/workflows",
          meta: {
            title: words(t("config_components_views_workflows_meta_title")),
            description: words(t("config_components_views_workflows_meta_description")),
          },
          nav: {
            group: words(t("config_components_views_workflows_nav_group")),
            label: words(t("config_components_views_workflows_nav_label")),
          },
        },
        pipeline: sourcingPipeline,
        ...pages([...collections, ...shellCollections], [...globals, ...shellGlobals], LIST_PAGES),
      },
    },
  },
  endpoints,
};

export default config;
