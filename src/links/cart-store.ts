import CartModule from "@medusajs/medusa/cart"
import StoreModule from "@medusajs/medusa/store"
import { defineLink } from "@medusajs/framework/utils"

export default defineLink(
  CartModule.linkable.cart,
  StoreModule.linkable.store
)