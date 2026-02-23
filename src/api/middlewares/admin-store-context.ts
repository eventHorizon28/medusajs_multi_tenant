// src/api/middlewares/admin-store-context.ts
import {
  MedusaRequest,
  MedusaResponse,
  MedusaNextFunction,
} from "@medusajs/framework/http";

/**
 * Middleware for admin routes
 * Extracts store_id from authenticated user
 * Runs AFTER Medusa's authentication middleware
 */
export async function adminStoreContext(
  req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction
) {
  const userId = req.auth_context?.actor_id;

  if (!userId) {
    // Let Medusa's auth middleware handle unauthorized requests.
    return next();
  }

  const tokenStoreId = req.auth_context?.app_metadata?.store_id;
  const tokenRole = req.auth_context?.app_metadata?.role;

  if (typeof tokenStoreId === "string" && tokenStoreId.length > 0) {
    req.store_id = tokenStoreId;
    req.user_role = typeof tokenRole === "string" ? tokenRole : undefined;

    req.scope.register({
      storeId: { resolve: () => tokenStoreId },
      userRole: { resolve: () => req.user_role },
    });

    return next();
  }

  // Fallback to DB lookup when token doesn't carry store metadata.
  const userService = req.scope.resolve("userService");

  try {
    const user = await userService.retrieve(userId, {
      select: ["id", "store_id", "role"]
    });

    if (!user.store_id) {
      return res.status(403).json({
        message: "User is not assigned to any store"
      });
    }

    // Attach to request
    req.store_id = user.store_id;
    req.user_role = user.role;
    
    req.scope.register({
      storeId: { resolve: () => user.store_id },
      userRole: { resolve: () => user.role }
    });

    return next();
  } catch {
    return res.status(500).json({
      message: "Failed to resolve user store context"
    });
  }
}
