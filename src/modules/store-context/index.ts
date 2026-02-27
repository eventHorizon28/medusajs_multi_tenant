import { Module } from "@medusajs/framework/utils";

import StoreContextModuleService from "./service";

export const STORE_CONTEXT_MODULE = "storeContextModule";

export default Module(STORE_CONTEXT_MODULE, {
  service: StoreContextModuleService,
});
