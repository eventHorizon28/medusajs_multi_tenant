import { defineMiddlewares } from '@medusajs/framework/http';
import { customerStoreContext } from "./middlewares/customer-store-context";
import { adminStoreContext } from "./middlewares/admin-store-context";
import { requireRole } from "./middlewares/require-role";

export default defineMiddlewares({
  routes: [
    {
      matcher: "/store/*",
      middlewares: [customerStoreContext],
    },
    {
      matcher: "/admin/*",
      middlewares: [adminStoreContext],
    },
    {
      matcher: "/admin/users/*",
      middlewares: [requireRole("owner", "admin")],
    },
  ],
});
