import type { Config } from "../../lib/config.ts";
import type { Endpoint } from "payload";

const retry: Config<Endpoint> = {
  path: "/automations/retry/:id",
  method: "post",
  handler: "#endpoints.platform.retryHandler",
};

const reconnect: Config<Endpoint> = {
  path: "/integrations/reconnect",
  method: "post",
  handler: "#endpoints.platform.reconnect",
};

const caseOverviewGet: Config<Endpoint> = {
  path: "/case-overview/:id",
  method: "get",
  handler: "#endpoints.platform.caseOverviewGet",
};

const handover: Config<Endpoint> = {
  path: "/case-overview/:id/handover",
  method: "post",
  handler: "#endpoints.platform.handoverHandler",
};

const reassign: Config<Endpoint> = {
  path: "/case-overview/:id/reassign",
  method: "post",
  handler: "#endpoints.platform.reassign",
};

const automations: Config<Endpoint> = {
  path: "/automations",
  method: "get",
  handler: "#endpoints.platform.automationsHandler",
};

const ruleSwitch: Config<Endpoint> = {
  path: "/automations/rule",
  method: "post",
  handler: "#endpoints.platform.ruleSwitch",
};

const reviewed: Config<Endpoint> = {
  path: "/automations/review/:id",
  method: "post",
  handler: "#endpoints.platform.reviewed",
};

const roles: Config<Endpoint> = {
  path: "/roles",
  method: "get",
  handler: "#endpoints.platform.rolesHandler",
};

const route: Config<Endpoint> = {
  path: "/on-call/route",
  method: "post",
  handler: "#endpoints.platform.route",
};

const routeAt: Config<Endpoint> = {
  path: "/on-call/route",
  method: "get",
  handler: "#endpoints.platform.routeAt",
};

const permission: Config<Endpoint> = {
  path: "/roles/permission",
  method: "post",
  handler: "#endpoints.platform.permissionHandler",
};

const rosterSave: Config<Endpoint> = {
  path: "/roles/roster",
  method: "post",
  handler: "#endpoints.platform.rosterSave",
};

const integrations: Config<Endpoint> = {
  path: "/integrations/status",
  method: "get",
  handler: "#endpoints.platform.integrationsHandler",
};

const staging: Config<Endpoint> = {
  path: "/integrations/staging",
  method: "post",
  handler: "#endpoints.platform.stagingHandler",
};

export const language: Config<Endpoint> = {
  path: "/integrations/language",
  method: "post",
  handler: "#endpoints.platform.languageHandler",
};

const project: Config<Endpoint> = {
  path: "/project",
  method: "get",
  handler: "#endpoints.platform.projectHandler",
};

export const platformEndpoints: Config<Endpoint[]> = [
  caseOverviewGet,
  handover,
  reassign,
  automations,
  retry,
  reviewed,
  ruleSwitch,
  roles,
  route,
  routeAt,
  permission,
  rosterSave,
  integrations,
  reconnect,
  staging,
  language,
  project,
];
