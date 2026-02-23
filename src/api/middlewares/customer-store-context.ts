// src/api/middleware/customer-store-context.ts
import { MedusaRequest, MedusaResponse, MedusaNextFunction } from "@medusajs/medusa";

/**
 * Middleware for customer/storefront routes
 * Accepts store_id from:
 * 1. x-store-id header (customers)
 * 2. Authenticated admin user (admins accessing storefront)
 */
export async function customerStoreContext(
  req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction
) {
  let storeId: string | undefined;

  // Priority 1: Check if admin already authenticated (from earlier middleware)
  if (req.user?.userId || req.user?.id) {
    const userService = req.scope.resolve("userService");
    
    try {
      const userId = req.user.userId || req.user.id;
      const user = await userService.retrieve(userId, {
        select: ["id", "store_id"]
      });
      
      if (user?.store_id) {
        storeId = user.store_id;
      }
    } catch {
      // User lookup failed, fall through to header check
    }
  }

  // Priority 2: Check x-store-id header (for customer requests)
  if (!storeId) {
    storeId = req.headers["x-store-id"] as string;
  }

  if (!storeId) {
    return res.status(400).json({
      message: "x-store-id header is required"
    });
  }

  // Validate store exists and is active
  const storeService = req.scope.resolve("storeService");
  
  try {
    const store = await storeService.retrieve(storeId, {
      select: ["id", "name", "status"]
    });

    if (!store) {
      return res.status(404).json({ message: "Store not found" });
    }

    if (store.status !== "active") {
      return res.status(403).json({ message: "Store is not active" });
    }

    // Attach to request for downstream use
    req.store_id = storeId;
    req.scope.register({
      storeId: { resolve: () => storeId }
    });

    next();
  } catch (error) {
    return res.status(500).json({ message: "Failed to validate store" });
  }
}

/*
**Now it works for both:**
Customer request:
GET /store/products
Headers: { x-store-id: "store_abc123" }
→ Uses header

Admin request:
GET /store/products  
Headers: { Authorization: "Bearer <admin-jwt>" }
→ Extracts store_id from authenticated admin user
*/
