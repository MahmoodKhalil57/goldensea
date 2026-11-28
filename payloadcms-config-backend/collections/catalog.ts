import type { Config } from "../../lib/config.ts";
import { t } from "../../lib/i18n.ts";
import type { CollectionConfig } from "payload";
import { CURRENCIES, STORE_OPTIONS, UNIT_OPTIONS, WAREHOUSE_OPTIONS, deskAccess } from "./shared.ts";
import { words } from "../../lib/collections.ts";

export const Products: Config<CollectionConfig> = {
  slug: "products",
  labels: {
    singular: t("collections_catalog_products_labels_singular"),
    plural: t("collections_catalog_products_labels_plural"),
  },
  admin: {
    useAsTitle: "name",
    defaultColumns: ["name", "store", "brand", "impa", "unit"],
    group: t("collections_catalog_products_group"),
    listSearchableFields: ["name", "impa", "issa", "oemPartNo"],
  },
  access: deskAccess,
  fields: [
    {
      type: "tabs",
      tabs: [
        {
          label: t("collections_catalog_products_0_0_label"),
          fields: [
            {
              name: "name",
              type: "text",
              label: t("collections_catalog_products_0_0_name_label"),
              localized: true,
              required: true,
              admin: {
                description: t("collections_catalog_products_0_0_name_description"),
                placeholder: t("collections_catalog_products_0_0_name_placeholder"),
              },
            },
            {
              name: "aliases",
              type: "array",
              label: t("collections_catalog_products_0_0_aliases_label"),
              labels: {
                singular: t("collections_catalog_products_0_0_aliases_labels_singular"),
                plural: t("collections_catalog_products_0_0_aliases_labels_plural"),
              },
              admin: {
                description: t("collections_catalog_products_0_0_aliases_description"),
              },
              fields: [
                {
                  name: "alias",
                  type: "text",
                  label: t("collections_catalog_products_0_0_aliases_alias_label"),
                  required: true,
                  admin: {
                    description: t("collections_catalog_products_0_0_aliases_alias_description"),
                    placeholder: t("collections_catalog_products_0_0_aliases_alias_placeholder"),
                  },
                },
              ],
            },
            {
              type: "row",
              fields: [
                {
                  name: "store",
                  type: "select",
                  label: t("collections_catalog_products_0_0_2_store_label"),
                  options: STORE_OPTIONS,
                  required: true,
                  admin: {
                    description: t("collections_catalog_products_0_0_2_store_description"),
                    placeholder: words(t("collections_catalog_products_0_0_2_store_placeholder")),
                  },
                },
                {
                  name: "impaSeries",
                  type: "text",
                  label: t("collections_catalog_products_0_0_2_impa_series_label"),
                  admin: {
                    description: t("collections_catalog_products_0_0_2_impa_series_description"),
                    placeholder: t("collections_catalog_products_0_0_2_impa_series_placeholder"),
                  },
                },
              ],
            },
            {
              type: "row",
              fields: [
                {
                  name: "brand",
                  type: "text",
                  label: t("collections_catalog_products_0_0_3_brand_label"),
                  admin: {
                    description: t("collections_catalog_products_0_0_3_brand_description"),
                    placeholder: t("collections_catalog_products_0_0_3_brand_placeholder"),
                  },
                },
                {
                  name: "oemPartNo",
                  type: "text",
                  label: t("collections_catalog_products_0_0_3_oem_part_no_label"),
                  admin: {
                    description: t("collections_catalog_products_0_0_3_oem_part_no_description"),
                    placeholder: t("collections_catalog_products_0_0_3_oem_part_no_placeholder"),
                  },
                },
              ],
            },
            {
              type: "row",
              fields: [
                {
                  name: "impa",
                  type: "text",
                  label: t("collections_catalog_products_0_0_4_impa_label"),
                  index: true,
                  admin: {
                    description: t("collections_catalog_products_0_0_4_impa_description"),
                    placeholder: t("collections_catalog_products_0_0_4_impa_placeholder"),
                  },
                },
                {
                  name: "issa",
                  type: "text",
                  label: t("collections_catalog_products_0_0_4_issa_label"),
                  admin: {
                    description: t("collections_catalog_products_0_0_4_issa_description"),
                    placeholder: t("collections_catalog_products_0_0_4_issa_placeholder"),
                  },
                },
                {
                  name: "hsCode",
                  type: "text",
                  label: t("collections_catalog_products_0_0_4_hs_code_label"),
                  admin: {
                    description: t("collections_catalog_products_0_0_4_hs_code_description"),
                    placeholder: t("collections_catalog_products_0_0_4_hs_code_placeholder"),
                  },
                },
              ],
            },
            {
              name: "specification",
              type: "textarea",
              label: t("collections_catalog_products_0_0_specification_label"),
              localized: true,
              admin: {
                description: t("collections_catalog_products_0_0_specification_description"),
                placeholder: t("collections_catalog_products_0_0_specification_placeholder"),
              },
            },
          ],
        },
        {
          label: t("collections_catalog_products_0_1_label"),
          fields: [
            {
              name: "unit",
              type: "select",
              options: UNIT_OPTIONS,
              required: true,
              defaultValue: "EA",
              label: t("collections_catalog_products_0_1_unit_label"),
              admin: {
                description: t("collections_catalog_products_0_1_unit_description"),
                placeholder: words(t("collections_catalog_products_0_1_unit_placeholder")),
              },
            },
            {
              name: "packs",
              type: "array",
              label: t("collections_catalog_products_0_1_packs_label"),
              labels: {
                singular: t("collections_catalog_products_0_1_packs_labels_singular"),
                plural: t("collections_catalog_products_0_1_packs_labels_plural"),
              },
              admin: {
                description: t("collections_catalog_products_0_1_packs_description"),
              },
              custom: {
                about: t("collections_catalog_products_0_1_packs_custom_about"),
              },
              fields: [
                {
                  type: "row",
                  fields: [
                    {
                      name: "label",
                      type: "text",
                      label: t("collections_catalog_products_0_1_packs_label_label"),
                      localized: true,
                      required: true,
                      admin: {
                        description: t("collections_catalog_products_0_1_packs_label_description"),
                        placeholder: t("collections_catalog_products_0_1_packs_label_placeholder"),
                      },
                    },
                    {
                      name: "baseQty",
                      type: "number",
                      required: true,
                      min: 0,
                      label: t("collections_catalog_products_0_1_packs_base_qty_label"),
                      admin: {
                        description: t("collections_catalog_products_0_1_packs_base_qty_description"),
                        placeholder: t("collections_catalog_products_0_1_packs_base_qty_placeholder"),
                      },
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: t("collections_catalog_products_0_2_label"),
          fields: [
            {
              name: "certificates",
              type: "select",
              label: t("collections_catalog_products_0_2_certificates_label"),
              hasMany: true,
              admin: {
                description: t("collections_catalog_products_0_2_certificates_description"),
                placeholder: words(t("collections_catalog_products_0_2_certificates_placeholder")),
              },
              options: [
                { value: "SDS", label: t("collections_catalog_products_0_2_certificates_options_sds_label") },
                { value: "TDS", label: t("collections_catalog_products_0_2_certificates_options_tds_label") },
                {
                  value: "Mill certificate",
                  label: t("collections_catalog_products_0_2_certificates_options_mill_certificate_label"),
                },
                { value: "EN 397", label: t("collections_catalog_products_0_2_certificates_options_en_397_label") },
                {
                  value: "EN ISO 11612",
                  label: t("collections_catalog_products_0_2_certificates_options_en_iso_11612_label"),
                },
                {
                  value: "MED / SOLAS",
                  label: t("collections_catalog_products_0_2_certificates_options_med_solas_label"),
                },
                {
                  value: "Test certificate",
                  label: t("collections_catalog_products_0_2_certificates_options_test_certificate_label"),
                },
                {
                  value: "Health certificate",
                  label: t("collections_catalog_products_0_2_certificates_options_health_certificate_label"),
                },
                { value: "Halal", label: t("collections_catalog_products_0_2_certificates_options_halal_label") },
                {
                  value: "Customs bond release",
                  label: t("collections_catalog_products_0_2_certificates_options_customs_bond_release_label"),
                },
              ],
            },
            {
              type: "row",
              fields: [
                {
                  name: "shelfLifeMonths",
                  type: "number",
                  min: 0,
                  label: t("collections_catalog_products_0_2_1_shelf_life_months_label"),
                  admin: {
                    description: t("collections_catalog_products_0_2_1_shelf_life_months_description"),
                    placeholder: t("collections_catalog_products_0_2_1_shelf_life_months_placeholder"),
                  },
                },
                {
                  name: "minShelfLifeMonths",
                  type: "number",
                  min: 0,
                  label: t("collections_catalog_products_0_2_1_min_shelf_life_months_label"),
                  admin: {
                    description: t("collections_catalog_products_0_2_1_min_shelf_life_months_description"),
                    placeholder: t("collections_catalog_products_0_2_1_min_shelf_life_months_placeholder"),
                  },
                },
              ],
            },
            {
              type: "row",
              fields: [
                {
                  name: "coldChain",
                  type: "checkbox",
                  label: t("collections_catalog_products_0_2_2_cold_chain_label"),
                  defaultValue: false,
                  admin: {
                    description: t("collections_catalog_products_0_2_2_cold_chain_description"),
                  },
                },
                {
                  name: "bonded",
                  type: "checkbox",
                  label: t("collections_catalog_products_0_2_2_bonded_label"),
                  defaultValue: false,
                  admin: {
                    description: t("collections_catalog_products_0_2_2_bonded_description"),
                  },
                },
                {
                  name: "licensed",
                  type: "checkbox",
                  label: t("collections_catalog_products_0_2_2_licensed_label"),
                  defaultValue: false,
                  admin: {
                    description: t("collections_catalog_products_0_2_2_licensed_description"),
                  },
                },
              ],
            },
          ],
        },
      ],
    },
    {
      name: "agency",
      type: "relationship",
      label: t("collections_catalog_products_agency_label"),
      relationTo: "suppliers",
      filterOptions: { kind: { equals: "agency" } },
      admin: {
        position: "sidebar",
        description: t("collections_catalog_products_agency_description"),
        placeholder: words(t("collections_catalog_products_agency_placeholder")),
      },
    },
    {
      name: "active",
      type: "checkbox",
      label: t("collections_catalog_products_active_label"),
      defaultValue: true,
      admin: {
        position: "sidebar",
        description: t("collections_catalog_products_active_description"),
      },
    },
  ],
};

export const SupplierPrices: Config<CollectionConfig> = {
  slug: "supplier-prices",
  labels: {
    singular: t("collections_catalog_supplier_prices_labels_singular"),
    plural: t("collections_catalog_supplier_prices_labels_plural"),
  },
  admin: {
    useAsTitle: "label",
    defaultColumns: ["product", "supplier", "price", "currency", "quotedAt", "validUntil", "source"],
    group: t("collections_catalog_supplier_prices_group"),
  },
  defaultSort: "-quotedAt",
  access: { ...deskAccess, read: "#backend.collections.catalog.supplierPricesAccessRead" },
  hooks: {
    beforeChange: ["#backend.collections.catalog.supplierPricesBeforeChange"],
  },
  fields: [
    {
      name: "label",
      type: "text",
      label: t("collections_catalog_supplier_prices_label_label"),
      admin: { hidden: true },
    },
    {
      type: "row",
      fields: [
        {
          name: "product",
          type: "relationship",
          label: t("collections_catalog_supplier_prices_1_product_label"),
          relationTo: "products",
          admin: {
            description: t("collections_catalog_supplier_prices_1_product_description"),
            placeholder: words(t("collections_catalog_supplier_prices_1_product_placeholder")),
          },
        },
        {
          name: "supplier",
          type: "relationship",
          label: t("collections_catalog_supplier_prices_1_supplier_label"),
          relationTo: "suppliers",
          required: true,
          admin: {
            description: t("collections_catalog_supplier_prices_1_supplier_description"),
            placeholder: words(t("collections_catalog_supplier_prices_1_supplier_placeholder")),
          },
        },
      ],
    },
    {
      name: "description",
      type: "text",
      label: t("collections_catalog_supplier_prices_description_label"),
      admin: {
        description: t("collections_catalog_supplier_prices_description_description"),
        placeholder: t("collections_catalog_supplier_prices_description_placeholder"),
      },
    },
    {
      type: "row",
      fields: [
        {
          name: "price",
          type: "number",
          label: t("collections_catalog_supplier_prices_3_price_label"),
          required: true,
          min: 0,
          admin: {
            description: t("collections_catalog_supplier_prices_3_price_description"),
            placeholder: t("collections_catalog_supplier_prices_3_price_placeholder"),
          },
        },
        {
          name: "currency",
          type: "select",
          label: t("collections_catalog_supplier_prices_3_currency_label"),
          options: CURRENCIES,
          required: true,
          defaultValue: "EGP",
          admin: {
            description: t("collections_catalog_supplier_prices_3_currency_description"),
            placeholder: words(t("collections_catalog_supplier_prices_3_currency_placeholder")),
          },
        },
        {
          name: "per",
          type: "text",
          label: t("collections_catalog_supplier_prices_3_per_label"),
          defaultValue: "EA",
          admin: {
            description: t("collections_catalog_supplier_prices_3_per_description"),
            placeholder: t("collections_catalog_supplier_prices_3_per_placeholder"),
          },
        },
      ],
    },
    {
      type: "row",
      fields: [
        {
          name: "quotedAt",
          type: "date",
          label: t("collections_catalog_supplier_prices_4_quoted_at_label"),
          required: true,
          admin: {
            description: t("collections_catalog_supplier_prices_4_quoted_at_description"),
          },
        },
        {
          name: "validUntil",
          type: "date",
          label: t("collections_catalog_supplier_prices_4_valid_until_label"),
          admin: { description: t("collections_catalog_supplier_prices_4_valid_until_description") },
        },
      ],
    },
    {
      type: "row",
      fields: [
        {
          name: "source",
          type: "select",
          label: t("collections_catalog_supplier_prices_5_source_label"),
          options: [
            { value: "Case offer", label: t("collections_catalog_supplier_prices_5_source_options_case_offer_label") },
            {
              value: "Email reply",
              label: t("collections_catalog_supplier_prices_5_source_options_email_reply_label"),
            },
            {
              value: "WhatsApp / phone",
              label: t("collections_catalog_supplier_prices_5_source_options_whats_app_phone_label"),
            },
            {
              value: "Purchase order",
              label: t("collections_catalog_supplier_prices_5_source_options_purchase_order_label"),
            },
            {
              value: "Agency pricelist",
              label: t("collections_catalog_supplier_prices_5_source_options_agency_pricelist_label"),
            },
          ],
          required: true,
          admin: {
            description: t("collections_catalog_supplier_prices_5_source_description"),
            placeholder: words(t("collections_catalog_supplier_prices_5_source_placeholder")),
          },
        },
        {
          name: "case",
          type: "relationship",
          label: t("collections_catalog_supplier_prices_5_case_label"),
          relationTo: "cases",
          admin: {
            description: t("collections_catalog_supplier_prices_5_case_description"),
            placeholder: words(t("collections_catalog_supplier_prices_5_case_placeholder")),
          },
        },
        {
          name: "ordered",
          type: "checkbox",
          label: t("collections_catalog_supplier_prices_5_ordered_label"),
          defaultValue: false,
          admin: { description: t("collections_catalog_supplier_prices_5_ordered_description") },
        },
      ],
    },
  ],
};

export const Pricelists: Config<CollectionConfig> = {
  slug: "pricelists",
  labels: {
    singular: t("collections_catalog_pricelists_labels_singular"),
    plural: t("collections_catalog_pricelists_labels_plural"),
  },
  admin: {
    useAsTitle: "title",
    defaultColumns: ["title", "principal", "currency", "discountPct", "validUntil", "status"],
    group: t("collections_catalog_pricelists_group"),
  },
  access: {
    read: "#backend.collections.catalog.pricelistsAccessRead",
    create: "#backend.collections.catalog.pricelistsAccessCreate",
    update: "#backend.collections.catalog.pricelistsAccessUpdate",
    delete: "#lib.collections.management",
  },
  fields: [
    {
      name: "title",
      type: "text",
      label: t("collections_catalog_pricelists_title_label"),
      localized: true,
      required: true,
      admin: {
        description: t("collections_catalog_pricelists_title_description"),
        placeholder: t("collections_catalog_pricelists_title_placeholder"),
      },
    },
    {
      name: "principal",
      type: "relationship",
      label: t("collections_catalog_pricelists_principal_label"),
      relationTo: "suppliers",
      required: true,
      admin: {
        description: t("collections_catalog_pricelists_principal_description"),
        placeholder: words(t("collections_catalog_pricelists_principal_placeholder")),
      },
      filterOptions: { kind: { equals: "agency" } },
    },
    {
      type: "row",
      fields: [
        {
          name: "currency",
          type: "select",
          label: t("collections_catalog_pricelists_2_currency_label"),
          options: CURRENCIES,
          required: true,
          admin: {
            description: t("collections_catalog_pricelists_2_currency_description"),
            placeholder: words(t("collections_catalog_pricelists_2_currency_placeholder")),
          },
        },
        {
          name: "discountPct",
          type: "number",
          label: t("collections_catalog_pricelists_2_discount_pct_label"),
          min: 0,
          max: 100,
          admin: {
            description: t("collections_catalog_pricelists_2_discount_pct_description"),
            placeholder: t("collections_catalog_pricelists_2_discount_pct_placeholder"),
          },
        },
        {
          name: "leadDays",
          type: "number",
          label: t("collections_catalog_pricelists_2_lead_days_label"),
          min: 0,
          admin: {
            description: t("collections_catalog_pricelists_2_lead_days_description"),
            placeholder: t("collections_catalog_pricelists_2_lead_days_placeholder"),
          },
        },
      ],
    },
    {
      type: "row",
      fields: [
        {
          name: "validFrom",
          type: "date",
          label: t("collections_catalog_pricelists_3_valid_from_label"),
          admin: { description: t("collections_catalog_pricelists_3_valid_from_description") },
        },
        {
          name: "validUntil",
          type: "date",
          label: t("collections_catalog_pricelists_3_valid_until_label"),
          admin: { description: t("collections_catalog_pricelists_3_valid_until_description") },
        },
      ],
    },
    {
      name: "file",
      type: "upload",
      relationTo: "media",
      label: t("collections_catalog_pricelists_file_label"),
      admin: { description: t("collections_catalog_pricelists_file_description") },
    },
    {
      name: "items",
      type: "array",
      label: t("collections_catalog_pricelists_items_label"),
      labels: {
        singular: t("collections_catalog_pricelists_items_labels_singular"),
        plural: t("collections_catalog_pricelists_items_labels_plural"),
      },
      admin: { description: t("collections_catalog_pricelists_items_description") },
      fields: [
        {
          type: "row",
          fields: [
            {
              name: "product",
              type: "relationship",
              label: t("collections_catalog_pricelists_items_product_label"),
              relationTo: "products",
              admin: {
                description: t("collections_catalog_pricelists_items_product_description"),
                placeholder: words(t("collections_catalog_pricelists_items_product_placeholder")),
              },
            },
            {
              name: "code",
              type: "text",
              label: t("collections_catalog_pricelists_items_code_label"),
              admin: {
                description: t("collections_catalog_pricelists_items_code_description"),
                placeholder: t("collections_catalog_pricelists_items_code_placeholder"),
              },
            },
            {
              name: "listPrice",
              type: "number",
              label: t("collections_catalog_pricelists_items_list_price_label"),
              min: 0,
              required: true,
              admin: {
                description: t("collections_catalog_pricelists_items_list_price_description"),
                placeholder: t("collections_catalog_pricelists_items_list_price_placeholder"),
              },
            },
          ],
        },
      ],
    },
    {
      name: "status",
      type: "select",
      label: t("collections_catalog_pricelists_status_label"),
      defaultValue: "Draft",
      options: [
        { value: "Draft", label: t("collections_catalog_pricelists_status_options_draft_label") },
        { value: "Approved", label: t("collections_catalog_pricelists_status_options_approved_label") },
        { value: "Superseded", label: t("collections_catalog_pricelists_status_options_superseded_label") },
        { value: "Expired", label: t("collections_catalog_pricelists_status_options_expired_label") },
      ],
      access: { update: "#lib.collections.isManagement" },
      admin: {
        position: "sidebar",
        description: t("collections_catalog_pricelists_status_description"),
        placeholder: words(t("collections_catalog_pricelists_status_placeholder")),
      },
    },
  ],
};

export const Stock: Config<CollectionConfig> = {
  slug: "stock",
  labels: {
    singular: t("collections_catalog_stock_labels_singular"),
    plural: t("collections_catalog_stock_labels_plural"),
  },
  admin: {
    useAsTitle: "label",
    defaultColumns: ["product", "warehouse", "onHand", "reserved", "available"],
    group: t("collections_catalog_stock_group"),
  },
  access: deskAccess,
  hooks: {
    beforeChange: ["#backend.collections.catalog.stockBeforeChange"],
  },
  fields: [
    { name: "label", type: "text", label: t("collections_catalog_stock_label_label"), admin: { hidden: true } },
    {
      type: "row",
      fields: [
        {
          name: "product",
          type: "relationship",
          label: t("collections_catalog_stock_1_product_label"),
          relationTo: "products",
          required: true,
          admin: {
            description: t("collections_catalog_stock_1_product_description"),
            placeholder: words(t("collections_catalog_stock_1_product_placeholder")),
          },
        },
        {
          name: "warehouse",
          type: "select",
          label: t("collections_catalog_stock_1_warehouse_label"),
          options: WAREHOUSE_OPTIONS,
          required: true,
          admin: {
            description: t("collections_catalog_stock_1_warehouse_description"),
            placeholder: words(t("collections_catalog_stock_1_warehouse_placeholder")),
          },
        },
        {
          name: "bin",
          type: "text",
          label: t("collections_catalog_stock_1_bin_label"),
          admin: {
            description: t("collections_catalog_stock_1_bin_description"),
            placeholder: t("collections_catalog_stock_1_bin_placeholder"),
          },
        },
      ],
    },
    {
      type: "row",
      fields: [
        {
          name: "onHand",
          type: "number",
          label: t("collections_catalog_stock_2_on_hand_label"),
          min: 0,
          defaultValue: 0,
          admin: {
            description: t("collections_catalog_stock_2_on_hand_description"),
            placeholder: t("collections_catalog_stock_2_on_hand_placeholder"),
          },
        },
        {
          name: "reserved",
          type: "number",
          label: t("collections_catalog_stock_2_reserved_label"),
          min: 0,
          defaultValue: 0,
          admin: {
            description: t("collections_catalog_stock_2_reserved_description"),
            placeholder: t("collections_catalog_stock_2_reserved_placeholder"),
          },
        },
        {
          name: "available",
          type: "number",
          label: t("collections_catalog_stock_2_available_label"),
          min: 0,
          admin: { readOnly: true, description: t("collections_catalog_stock_2_available_description") },
        },
      ],
    },
    {
      name: "avgCostEGP",
      type: "number",
      label: t("collections_catalog_stock_avg_cost_egp_label"),
      min: 0,
      access: { read: "#lib.collections.costVisible" },
      admin: {
        description: t("collections_catalog_stock_avg_cost_egp_description"),
        placeholder: t("collections_catalog_stock_avg_cost_egp_placeholder"),
      },
    },
    {
      name: "lots",
      type: "array",
      label: t("collections_catalog_stock_lots_label"),
      labels: {
        singular: t("collections_catalog_stock_lots_labels_singular"),
        plural: t("collections_catalog_stock_lots_labels_plural"),
      },
      admin: {
        description: t("collections_catalog_stock_lots_description"),
      },
      fields: [
        {
          type: "row",
          fields: [
            {
              name: "lot",
              type: "text",
              label: t("collections_catalog_stock_lots_lot_label"),
              required: true,
              admin: {
                description: t("collections_catalog_stock_lots_lot_description"),
                placeholder: t("collections_catalog_stock_lots_lot_placeholder"),
              },
            },
            {
              name: "expiry",
              type: "date",
              label: t("collections_catalog_stock_lots_expiry_label"),
              admin: {
                description: t("collections_catalog_stock_lots_expiry_description"),
              },
            },
            {
              name: "qty",
              type: "number",
              label: t("collections_catalog_stock_lots_qty_label"),
              min: 0,
              required: true,
              admin: {
                description: t("collections_catalog_stock_lots_qty_description"),
                placeholder: t("collections_catalog_stock_lots_qty_placeholder"),
              },
            },
          ],
        },
      ],
    },
    {
      name: "heldFor",
      type: "relationship",
      label: t("collections_catalog_stock_held_for_label"),
      relationTo: "cases",
      admin: {
        position: "sidebar",
        description: t("collections_catalog_stock_held_for_description"),
        placeholder: words(t("collections_catalog_stock_held_for_placeholder")),
      },
    },
  ],
};
