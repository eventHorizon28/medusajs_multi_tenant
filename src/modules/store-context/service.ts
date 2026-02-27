import { MedusaService } from "@medusajs/framework/utils";

import StoreContext from "./models/store-context";

class StoreContextModuleService extends MedusaService({
  StoreContext,
}) {}

export default StoreContextModuleService;
