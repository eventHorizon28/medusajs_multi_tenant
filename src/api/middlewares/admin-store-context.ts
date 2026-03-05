import {
  MedusaRequest,
  MedusaResponse,
  MedusaNextFunction,
} from "@medusajs/framework/http";
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils";

/**
 * Middleware for admin routes.
 * Resolves tenant context from the authenticated admin user -> store link.
 */
export async function adminStoreContext(
  req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction
) {
  const userId = req.auth_context?.actor_id;

  if (!userId) {
    return next();
  }

  const link = req.scope.resolve(ContainerRegistrationKeys.LINK) as any;

  const userStoreLinkModule = link.getLinkModule(
    Modules.USER,
    "user_id",
    Modules.STORE,
    "store_id"
  );

  if (!userStoreLinkModule) {
    return res.status(500).json({
      message: "User-store link module is not available.",
    });
  }

  const links = (await userStoreLinkModule.list(
    { user_id: userId },
    { take: 1, select: ["store_id"] }
  )) as Array<{ store_id: string }>;

  const storeId = links[0]?.store_id;
  if (!storeId || typeof storeId !== "string") {
    return res.status(403).json({
      message: "User is not linked to any store.",
    });
  }

  const tokenRole = req.auth_context?.app_metadata?.role;
  req.store_id = storeId;
  //  req.store_id =
    // typeof req.auth_context?.app_metadata?.store_id === "string"
    //   ? req.auth_context.app_metadata.store_id
    //   : undefined;
  req.user_role = typeof tokenRole === "string" ? tokenRole : undefined;

  req.scope.register({
    storeId: { resolve: () => storeId },
    userRole: { resolve: () => req.user_role },
  });

  return next();
}
