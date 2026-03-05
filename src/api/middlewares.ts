import { defineMiddlewares } from '@medusajs/framework/http';
import { Modules } from "@medusajs/framework/utils";
import { customerStoreContext } from "./middlewares/customer-store-context";
import { adminStoreContext } from "./middlewares/admin-store-context";
import { linkOnCreateStoreByPath } from "./middlewares/link-on-create-store";
import { filterByStoreLink } from "./middlewares/filter-by-store-link";
import { attachStoreToInvite } from "./middlewares/attach-store-to-invite";
import { requireRole } from "./middlewares/require-role";

const adminStoreLinkOnCreate = linkOnCreateStoreByPath([
//   {
//     path: "/admin/api-keys",
//     responseKey: "api_key",
//     moduleKey: Modules.API_KEY,
//     moduleIdKey: "api_key_id",
//   },
  {
    path: "/admin/campaigns",
    responseKey: "campaign",
    moduleKey: Modules.PROMOTION,
    moduleIdKey: "campaign_id",
  },
  {
    path: "/admin/customer-groups",
    responseKey: "customer_group",
    moduleKey: Modules.CUSTOMER,
    moduleIdKey: "customer_group_id",
  },
  {
    path: "/admin/customers",
    responseKey: "customer",
    moduleKey: Modules.CUSTOMER,
    moduleIdKey: "customer_id",
  },
  {
    path: "/admin/inventory-items",
    responseKey: "inventory_item",
    moduleKey: Modules.INVENTORY,
    moduleIdKey: "inventory_item_id",
  },
  {
    path: "/admin/price-lists",
    responseKey: "price_list",
    moduleKey: Modules.PRICING,
    moduleIdKey: "price_list_id",
  },
  {
    path: "/admin/collections",
    responseKey: "collection",
    moduleKey: Modules.PRODUCT,
    moduleIdKey: "product_collection_id",
  },
  {
    path: "/admin/product-categories",
    responseKey: "product_category",
    moduleKey: Modules.PRODUCT,
    moduleIdKey: "product_category_id",
  },
  {
    path: "/admin/product-tags",
    responseKey: "product_tag",
    moduleKey: Modules.PRODUCT,
    moduleIdKey: "product_tag_id",
  },
  {
    path: "/admin/product-types",
    responseKey: "product_type",
    moduleKey: Modules.PRODUCT,
    moduleIdKey: "product_type_id",
  },
  {
    path: "/admin/promotions",
    responseKey: "promotion",
    moduleKey: Modules.PROMOTION,
    moduleIdKey: "promotion_id",
  },
  {
    path: "/admin/regions",
    responseKey: "region",
    moduleKey: Modules.REGION,
    moduleIdKey: "region_id",
  },
  {
    path: "/admin/stock-locations",
    responseKey: "stock_location",
    moduleKey: Modules.STOCK_LOCATION,
    moduleIdKey: "stock_location_id",
  },
]);

const storeStoreLinkOnCreate = linkOnCreateStoreByPath([
  {
    path: "/store/carts",
    responseKey: "cart",
    moduleKey: Modules.CART,
    moduleIdKey: "cart_id",
  },
  {
    path: "/store/customers",
    responseKey: "customer",
    moduleKey: Modules.CUSTOMER,
    moduleIdKey: "customer_id",
  },
]);

const adminStoreReadFilter = filterByStoreLink([
  {
    path: "/admin/campaigns",
    moduleKey: Modules.PROMOTION,
    moduleIdKey: "campaign_id",
  },
  {
    path: "/admin/customer-groups",
    moduleKey: Modules.CUSTOMER,
    moduleIdKey: "customer_group_id",
  },
  {
    path: "/admin/customers",
    moduleKey: Modules.CUSTOMER,
    moduleIdKey: "customer_id",
  },
  {
    path: "/admin/inventory-items",
    moduleKey: Modules.INVENTORY,
    moduleIdKey: "inventory_item_id",
  },
  {
    path: "/admin/price-lists",
    moduleKey: Modules.PRICING,
    moduleIdKey: "price_list_id",
  },
  {
    path: "/admin/collections",
    moduleKey: Modules.PRODUCT,
    moduleIdKey: "product_collection_id",
  },
  {
    path: "/admin/product-categories",
    moduleKey: Modules.PRODUCT,
    moduleIdKey: "product_category_id",
  },
  {
    path: "/admin/product-tags",
    moduleKey: Modules.PRODUCT,
    moduleIdKey: "product_tag_id",
  },
  {
    path: "/admin/product-types",
    moduleKey: Modules.PRODUCT,
    moduleIdKey: "product_type_id",
  },
  {
    path: "/admin/promotions",
    moduleKey: Modules.PROMOTION,
    moduleIdKey: "promotion_id",
  },
  {
    path: "/admin/regions",
    moduleKey: Modules.REGION,
    moduleIdKey: "region_id",
  },
  {
    path: "/admin/stock-locations",
    moduleKey: Modules.STOCK_LOCATION,
    moduleIdKey: "stock_location_id",
  },
  {
    path: "/admin/products",
    moduleKey: Modules.PRODUCT,
    moduleIdKey: "product_id",
  },
]);

const storeReadFilter = filterByStoreLink([
  {
    path: "/store/products",
    moduleKey: Modules.PRODUCT,
    moduleIdKey: "product_id",
  },
  {
    path: "/store/product-categories",
    moduleKey: Modules.PRODUCT,
    moduleIdKey: "product_category_id",
  },
  {
    path: "/store/product-tags",
    moduleKey: Modules.PRODUCT,
    moduleIdKey: "product_tag_id",
  },
  {
    path: "/store/product-types",
    moduleKey: Modules.PRODUCT,
    moduleIdKey: "product_type_id",
  },
  {
    path: "/store/collections",
    moduleKey: Modules.PRODUCT,
    moduleIdKey: "product_collection_id",
  },
  {
    path: "/store/regions",
    moduleKey: Modules.REGION,
    moduleIdKey: "region_id",
  },
]);

export default defineMiddlewares({
  routes: [
    {
      matcher: "/store/*",
      middlewares: [customerStoreContext, storeReadFilter, storeStoreLinkOnCreate],
    },
    {
      matcher: "/admin/*",
      middlewares: [adminStoreContext, adminStoreReadFilter, adminStoreLinkOnCreate],
    },
    {
      matcher: "/admin/invites",
      methods: ["POST"],
      middlewares: [attachStoreToInvite],
    },
    {
      matcher: "/admin/users/*",
      middlewares: [requireRole("owner", "admin")],
    },
  ],
});
