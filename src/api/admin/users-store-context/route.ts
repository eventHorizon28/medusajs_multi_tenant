import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import {
  ContainerRegistrationKeys,
  MedusaError,
  Modules,
} from "@medusajs/framework/utils";
import { STORE_CONTEXT_MODULE } from "../../../modules/store-context";

type StoreContextBody = {
  user_id?: string;
  store_id?: string;
};

export const POST = async (req: MedusaRequest, res: MedusaResponse) => {
  const { user_id, store_id } = (req.body || {}) as StoreContextBody;

  if (!user_id || typeof user_id !== "string") {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "user_id is required");
  }

  if (!store_id || typeof store_id !== "string") {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "store_id is required");
  }

  const link = req.scope.resolve(ContainerRegistrationKeys.LINK) as any;
  const storeContextService = req.scope.resolve(STORE_CONTEXT_MODULE) as any;

  const [existingStoreContext] = await storeContextService.listStoreContexts(
    { store_id },
    { take: 1 }
  );

  const storeContext =
    existingStoreContext ||
    (await storeContextService.createStoreContexts({
      store_id,
    }));

  const userStoreLinkModule = link.getLinkModule(
    Modules.USER,
    "user_id",
    STORE_CONTEXT_MODULE,
    "store_context_id"
  );

  if (!userStoreLinkModule) {
    throw new MedusaError(
      MedusaError.Types.UNEXPECTED_STATE,
      "User-store-context link module is not available"
    );
  }

  const existingLinks = (await userStoreLinkModule.list(
    { user_id },
    { select: ["user_id", "store_context_id"] }
  )) as Array<{ user_id: string; store_context_id: string }>;

  if (existingLinks.length) {
    await link.dismiss(
      existingLinks.map((item) => ({
        [Modules.USER]: { user_id: item.user_id },
        [STORE_CONTEXT_MODULE]: { store_context_id: item.store_context_id },
      }))
    );
  }

  await link.create({
    [Modules.USER]: { user_id },
    [STORE_CONTEXT_MODULE]: { store_context_id: storeContext.id },
  });

  return res.status(200).json({
    user_id,
    store_id,
    message: "User linked to store context successfully.",
  });
};
