import ProductModule from "@medusajs/medusa/product";
import { defineLink } from "@medusajs/framework/utils";

import StoreContextModule from "../modules/store-context";

export default defineLink(
  ProductModule.linkable.product,
  StoreContextModule.linkable.storeContext
);
