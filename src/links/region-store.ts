import RegionModule from "@medusajs/medusa/region"
import StoreModule from "@medusajs/medusa/store"
import { defineLink } from "@medusajs/framework/utils"

export default defineLink(
  RegionModule.linkable.region,
  StoreModule.linkable.store
)