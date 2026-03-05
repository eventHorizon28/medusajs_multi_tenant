import PromotionModule from "@medusajs/medusa/promotion"
import StoreModule from "@medusajs/medusa/store"
import { defineLink } from "@medusajs/framework/utils"

export default defineLink(
  PromotionModule.linkable.promotion,
  StoreModule.linkable.store
)