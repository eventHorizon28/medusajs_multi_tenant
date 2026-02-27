import { model } from "@medusajs/framework/utils";

const StoreContext = model.define("store_context", {
  id: model.id().primaryKey(),
  store_id: model.text().unique().index(),
});

export default StoreContext;
