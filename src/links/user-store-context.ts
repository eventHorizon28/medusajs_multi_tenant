import UserModule from "@medusajs/medusa/user";
import { defineLink } from "@medusajs/framework/utils";

import StoreContextModule from "../modules/store-context";

export default defineLink(
  UserModule.linkable.user,
  StoreContextModule.linkable.storeContext
);
