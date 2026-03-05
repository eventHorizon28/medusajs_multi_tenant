import PaymentModule from "@medusajs/medusa/payment"
import StoreModule from "@medusajs/medusa/store"
import { defineLink } from "@medusajs/framework/utils"

export default defineLink(
  PaymentModule.linkable.paymentCollection,
  StoreModule.linkable.store
)