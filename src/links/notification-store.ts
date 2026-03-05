import NotificationModule from "@medusajs/medusa/notification"
import StoreModule from "@medusajs/medusa/store"
import { defineLink } from "@medusajs/framework/utils"

export default defineLink(
  NotificationModule.linkable.notification,
  StoreModule.linkable.store
)