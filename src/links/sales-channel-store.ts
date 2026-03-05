import SalesChannelModule from "@medusajs/medusa/sales-channel"
import StoreModule from "@medusajs/medusa/store"
import { defineLink } from "@medusajs/framework/utils"

export default defineLink(
  SalesChannelModule.linkable.salesChannel,
  StoreModule.linkable.store
)