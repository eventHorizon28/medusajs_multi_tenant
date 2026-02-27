import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { ContainerRegistrationKeys, MedusaError, Modules } from "@medusajs/framework/utils";

import { STORE_CONTEXT_MODULE } from "../../../../../modules/store-context";

export const POST = async (req: MedusaRequest, res: MedusaResponse) => {
  const productId = req.params.id;
  const body = (req.body || {}) as { store_id?: string };

  const storeId = body.store_id || req.store_id;

  if (!productId) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "Missing product id");
  }

  if (!storeId || typeof storeId !== "string") {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "store_id is required");
  }

  const link = req.scope.resolve(ContainerRegistrationKeys.LINK) as any;
  const storeContextService = req.scope.resolve(STORE_CONTEXT_MODULE) as any;

  const [existingStoreContext] = await storeContextService.listStoreContexts(
    { store_id: storeId },
    { take: 1 }
  );

  const storeContext =
    existingStoreContext ||
    (await storeContextService.createStoreContexts({
      store_id: storeId,
    }));

  try {
    await link.create({
      [Modules.PRODUCT]: { product_id: productId },
      [STORE_CONTEXT_MODULE]: { store_context_id: storeContext.id },
    });
  } catch (error: any) {
    throw new MedusaError(
      MedusaError.Types.UNEXPECTED_STATE,
      error?.message || "Failed to create product-store context link"
    );
  }

  return res.status(200).json({
    product_id: productId,
    store_context_id: storeContext.id,
    store_id: storeContext.store_id,
  });
};
