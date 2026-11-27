import type { WidgetScope } from "saastemlycrm-design-system/contracts";
import { ROLES } from "../queries/aside.ts";

export const roleOf = ({ user }: WidgetScope): string => (user.role && ROLES.includes(user.role) ? user.role : "desk");

export const forRoles =
  (...roles: string[]) =>
  (scope: WidgetScope) =>
    roles.includes(roleOf(scope));

export const exceptRoles =
  (...roles: string[]) =>
  (scope: WidgetScope) =>
    !roles.includes(roleOf(scope));
