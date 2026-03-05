import CustomerModule from "@medusajs/medusa/customer"
import StoreModule from "@medusajs/medusa/store"
import { defineLink } from "@medusajs/framework/utils"

export default defineLink(
  CustomerModule.linkable.customerGroup,
  StoreModule.linkable.store
)
