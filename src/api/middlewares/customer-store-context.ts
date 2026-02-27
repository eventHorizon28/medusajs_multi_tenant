// src/api/middlewares/customer-store-context.ts
import {
  MedusaRequest,
  MedusaResponse,
  MedusaNextFunction,
} from "@medusajs/framework/http";

/**
 * Middleware for customer/storefront routes.
 * Accepts store context from:
 * 1. x-store-context-id header (preferred)
 * 2. Authenticated metadata (store_context_id)
 * 3. x-store-id/auth metadata fallback, mapped to store_context
 */
export async function customerStoreContext(
  req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction
) {
  let storeContextId: string | undefined = req.store_context_id;
  let storeId: string | undefined = req.store_id;

  // Priority 1: store_context metadata in auth token (if present).
  if (!storeContextId) {
    const tokenStoreContextId = req.auth_context?.app_metadata?.store_context_id;
    if (
      typeof tokenStoreContextId === "string" &&
      tokenStoreContextId.length > 0
    ) {
      storeContextId = tokenStoreContextId;
    }
  }

  // Priority 2: x-store-context-id header.
  if (!storeContextId) {
    const headerValue = req.headers["x-store-context-id"];
    if (Array.isArray(headerValue)) {
      storeContextId = headerValue[0];
    } else if (typeof headerValue === "string") {
      storeContextId = headerValue;
    }
  }

  // Priority 3: store_id metadata in auth token (fallback).
  if (!storeId) {
    const tokenStoreId = req.auth_context?.app_metadata?.store_id;
    if (typeof tokenStoreId === "string" && tokenStoreId.length > 0) {
      storeId = tokenStoreId;
    }
  }

  // Priority 4: x-store-id header (fallback).
  if (!storeId) {
    const headerValue = req.headers["x-store-id"];
    if (Array.isArray(headerValue)) {
      storeId = headerValue[0];
    } else if (typeof headerValue === "string") {
      storeId = headerValue;
    }
  }

  if (!storeContextId && (!storeId || !storeId.trim())) {
    return res.status(400).json({
      message: "x-store-context-id or x-store-id header is required",
    });
  }

  if (storeContextId) {
    storeContextId = storeContextId.trim();
  }
  if (storeId) {
    storeId = storeId.trim();
  }

  const storeContextService = req.scope.resolve(STORE_CONTEXT_MODULE) as any;

  try {
    // If only store_id is provided, map it to a store_context_id once.
    if (!storeContextId && storeId) {
      const [storeContext] = await storeContextService.listStoreContexts(
        { store_id: storeId },
        { take: 1, select: ["id", "store_id"] }
      );

      if (!storeContext?.id) {
        return res.status(403).json({
          message: "No store context found for provided store_id",
        });
      }

      storeContextId = storeContext.id;
    }

    req.store_context_id = storeContextId;
    req.store_id = storeId;
    req.scope.register({
      storeContextId: { resolve: () => storeContextId },
      storeId: { resolve: () => storeId },
    });

    return next();
  } catch {
    return res.status(500).json({ message: "Failed to validate store" });
  }
}
