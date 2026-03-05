import {
  MedusaRequest,
  MedusaResponse,
  MedusaNextFunction,
} from "@medusajs/framework/http";
import { Modules } from "@medusajs/framework/utils";

/**
 * Middleware for customer/storefront routes.
 * Resolves store context from:
 * 1. Authenticated metadata (store_id)
 * 2. x-store-id header
 */
export async function customerStoreContext(
  req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction
) {
  let storeId: string | undefined = req.store_id;

  if (!storeId) {
    const tokenStoreId = req.auth_context?.app_metadata?.store_id;
    if (typeof tokenStoreId === "string" && tokenStoreId.length > 0) {
      storeId = tokenStoreId;
    }
  }

  if (!storeId) {
    const headerValue = req.headers["x-store-id"];
    if (Array.isArray(headerValue)) {
      storeId = headerValue[0];
    } else if (typeof headerValue === "string") {
      storeId = headerValue;
    }
  }

  if (!storeId || !storeId.trim()) {
    return res.status(400).json({
      message: "x-store-id header is required",
    });
  }

  storeId = storeId.trim();
  const storeService = req.scope.resolve(Modules.STORE) as any;

  try {
    const store = await storeService.retrieveStore(storeId).catch(() => null);

    if (!store) {
      return res.status(403).json({
        message: "Invalid store_id",
      });
    }

    req.store_id = storeId;
    req.scope.register({
      storeId: { resolve: () => storeId },
    });

    return next();
  } catch {
    return res.status(500).json({ message: "Failed to validate store" });
  }
}
