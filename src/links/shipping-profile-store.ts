import FulfillmentModule from "@medusajs/medusa/fulfillment"
import StoreModule from "@medusajs/medusa/store"
import { defineLink } from "@medusajs/framework/utils"

export default defineLink(
  FulfillmentModule.linkable.shippingProfile,
  StoreModule.linkable.store
)