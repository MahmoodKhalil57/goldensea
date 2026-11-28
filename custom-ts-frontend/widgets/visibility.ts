import { helper } from "saastemlycrm-design-system/contracts";
import type { WidgetScope } from "saastemlycrm-design-system/contracts";

export const ROLES = ["management", "finance-director", "operations", "sales", "office-admin"];

export const roleOf = helper(({ user }: WidgetScope): string =>
  user.role && ROLES.includes(user.role) ? user.role : "desk",
);

export const forRoles = helper(
  (...roles: string[]) =>
    (scope: WidgetScope) =>
      roles.includes(roleOf(scope)),
);

export const exceptRoles = helper(
  (...roles: string[]) =>
    (scope: WidgetScope) =>
      !roles.includes(roleOf(scope)),
);
