import FulfillmentModule from "@medusajs/medusa/fulfillment"
import StoreModule from "@medusajs/medusa/store"
import { defineLink } from "@medusajs/framework/utils"

export default defineLink(
  FulfillmentModule.linkable.shippingOption,
  StoreModule.linkable.store
)