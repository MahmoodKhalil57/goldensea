import * as fields from "../../validators/fields.ts";
import { field } from "saastemlycrm-design-system/payload";
import type { CollectionConfig } from "payload";
import type { At } from "saastemlycrm-design-system/contracts";

export const supplierPricesAccessRead: At<CollectionConfig, ["access", "read"]> = ({ req }) =>
  Boolean(req.user) && req.user?.role !== "sales";

export const supplierPricesBeforeChange: At<CollectionConfig, ["hooks", "beforeChange", number]> = async ({
  data,
  req,
}) => {
  const product = data.product
    ? await req.payload
        .findByID({ collection: "products" as never, id: String(data.product), depth: 0 })
        .catch(() => null)
    : null;
  data.label = `${(product as { name?: string } | null)?.name ?? data.description ?? "Item"} · ${data.currency ?? ""} ${data.price ?? ""}`;
  return data;
};

export const pricelistsAccessRead: At<CollectionConfig, ["access", "read"]> = ({ req }) => Boolean(req.user);

export const pricelistsAccessCreate: At<CollectionConfig, ["access", "create"]> = ({ req }) => Boolean(req.user);

export const pricelistsAccessUpdate: At<CollectionConfig, ["access", "update"]> = ({ req }) => Boolean(req.user);

export const stockBeforeChange: At<CollectionConfig, ["hooks", "beforeChange", number]> = async ({ data, req }) => {
  const lots = (data.lots as { qty?: number }[] | undefined) ?? [];
  if (lots.length) data.onHand = lots.reduce((s, l) => s + (Number(l.qty) || 0), 0);
  data.available = Math.max(0, (Number(data.onHand) || 0) - (Number(data.reserved) || 0));
  const p = data.product
    ? await req.payload
        .findByID({ collection: "products" as never, id: String(data.product), depth: 0 })
        .catch(() => null)
    : null;
  data.label = `${(p as { name?: string } | null)?.name ?? "Item"} · ${data.warehouse ?? ""}`;
  return data;
};

export const productsUnNumberValidate: At<
  CollectionConfig,
  [
    "fields",
    number,
    { type: "tabs" },
    "tabs",
    number,
    "fields",
    number,
    { type: "row" },
    "fields",
    number,
    { type: "text" },
    "validate",
  ]
> = field(fields.unNumber);
