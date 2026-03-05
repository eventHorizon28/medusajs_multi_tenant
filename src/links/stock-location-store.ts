import StockLocationModule from "@medusajs/medusa/stock-location"
import StoreModule from "@medusajs/medusa/store"
import { defineLink } from "@medusajs/framework/utils"

export default defineLink(
  StockLocationModule.linkable.stockLocation,
  StoreModule.linkable.store
)
