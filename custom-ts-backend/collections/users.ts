import type { CollectionConfig } from "payload";
import type { At } from "saastemlycrm-design-system/contracts";

export const usersAccessRead: At<CollectionConfig, ["access", "read"]> = ({ req }) => Boolean(req.user);

export const usersAccessCreate: At<CollectionConfig, ["access", "create"]> = ({ req }) =>
  req.user?.role === "management";

export const usersAccessUpdate: At<CollectionConfig, ["access", "update"]> = ({ req, id }) =>
  !!req.user && (req.user.role === "management" || req.user.id === id);

export const usersAccessDelete: At<CollectionConfig, ["access", "delete"]> = ({ req }) =>
  req.user?.role === "management";

export const usersRoleAccessUpdate: At<
  CollectionConfig,
  ["fields", number, { type: "select" }, "access", "update"]
> = ({ req }) => req.user?.role === "management";
