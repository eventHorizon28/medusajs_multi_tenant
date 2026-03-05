import {
  MedusaRequest,
  MedusaResponse,
  MedusaNextFunction,
} from "@medusajs/framework/http";

/**
 * Ensures admin invite payload carries the current tenant store_id in metadata.
 */
export async function attachStoreToInvite(
  req: MedusaRequest,
  _res: MedusaResponse,
  next: MedusaNextFunction
) {
  const storeId = req.store_id;

  if (!storeId) {
    return next();
  }

  const applyStoreId = (target: any) => {
    if (!target || typeof target !== "object") {
      return;
    }

    const metadata =
      target.metadata && typeof target.metadata === "object"
        ? target.metadata
        : {};

    target.metadata = {
      ...metadata,
      store_id: storeId,
    };
  };

  applyStoreId(req.body);
  applyStoreId((req as any).validatedBody);

  return next();
}
