import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import {
  ContainerRegistrationKeys,
  MedusaError,
  Modules,
} from "@medusajs/framework/utils";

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

  const userStoreLinkModule = link.getLinkModule(
    Modules.USER,
    "user_id",
    Modules.STORE,
    "store_id"
  );

  if (!userStoreLinkModule) {
    throw new MedusaError(
      MedusaError.Types.UNEXPECTED_STATE,
      "User-store link module is not available"
    );
  }

  const existingLinks = (await userStoreLinkModule.list(
    { user_id },
    { select: ["user_id", "store_id"] }
  )) as Array<{ user_id: string; store_id: string }>;

  if (existingLinks.length) {
    await link.dismiss(
      existingLinks.map((item) => ({
        [Modules.USER]: { user_id: item.user_id },
        [Modules.STORE]: { store_id: item.store_id },
      }))
    );
  }

  await link.create({
    [Modules.USER]: { user_id },
    [Modules.STORE]: { store_id },
  });

  return res.status(200).json({
    user_id,
    store_id,
    message: "User linked to store successfully.",
  });
};
