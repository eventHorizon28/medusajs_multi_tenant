import {
  MedusaRequest,
  MedusaResponse,
  MedusaNextFunction,
} from "@medusajs/framework/http";
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils";
import { STORE_CONTEXT_MODULE } from "../../modules/store-context";

/**
 * Middleware for admin routes.
 * Resolves tenant context from authenticated JWT app_metadata.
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
    STORE_CONTEXT_MODULE,
    "store_context_id"
  );

  if (!userStoreLinkModule) {
    return res.status(500).json({
      message: "User-store-context link module is not available.",
    });
  }

  const links = (await userStoreLinkModule.list(
    { user_id: userId },
    { take: 1, select: ["store_context_id"] }
  )) as Array<{ store_context_id: string }>;

  const storeContextId = links[0]?.store_context_id;
  if (!storeContextId || typeof storeContextId !== "string") {
    return res.status(403).json({
      message: "User is not linked to any store context.",
    });
  }

  const tokenRole = req.auth_context?.app_metadata?.role;
  req.store_context_id = storeContextId;
  req.store_id =
    typeof req.auth_context?.app_metadata?.store_id === "string"
      ? req.auth_context.app_metadata.store_id
      : undefined;
  req.user_role = typeof tokenRole === "string" ? tokenRole : undefined;

  req.scope.register({
    storeContextId: { resolve: () => storeContextId },
    storeId: { resolve: () => req.store_id },
    userRole: { resolve: () => req.user_role },
  });

  return next();
}
