import PricingModule from "@medusajs/medusa/pricing"
import StoreModule from "@medusajs/medusa/store"
import { defineLink } from "@medusajs/framework/utils"

export default defineLink(
  PricingModule.linkable.priceList,
  StoreModule.linkable.store
)
