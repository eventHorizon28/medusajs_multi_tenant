import { defineMiddlewares } from '@medusajs/framework/http';
import { customerStoreContext } from "./middlewares/customer-store-context";
import { adminStoreContext } from "./middlewares/admin-store-context";
import { requireRole } from "./middlewares/require-role";

export default defineMiddlewares({
  routes: [
    // Customer storefront routes - require x-store-id header
    {
      matcher: "/store/*",
      middlewares: [customerStoreContext]
    },

    // Admin routes - extract store_id from authenticated user
    // EXCEPT auth routes (login, register, password reset)
    {
      matcher: "/admin/*",
      middlewares: [adminStoreContext],
      excludes: [
        "/admin/auth",           // Login
        "/admin/auth/token",     // Refresh token
        "/admin/invites/accept", // Accept invite (no auth yet)
        "/admin/users/password-token", // Password reset request
        "/admin/users/reset-password"  // Password reset
      ]
    },

    // Admin user management - only owner/admin can access
    {
      matcher: "/admin/users/*",
      middlewares: [requireRole("owner", "admin")]
    }
  ]
});