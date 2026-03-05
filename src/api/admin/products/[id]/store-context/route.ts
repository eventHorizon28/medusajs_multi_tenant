import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { ContainerRegistrationKeys, MedusaError, Modules } from "@medusajs/framework/utils";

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

  try {
    await link.create({
      [Modules.PRODUCT]: { product_id: productId },
      [Modules.STORE]: { store_id: storeId },
    });
  } catch (error: any) {
    throw new MedusaError(
      MedusaError.Types.UNEXPECTED_STATE,
      error?.message || "Failed to create product-store link"
    );
  }

  return res.status(200).json({
    product_id: productId,
    store_id: storeId,
  });
};
