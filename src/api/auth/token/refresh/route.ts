import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { Modules } from "@medusajs/framework/utils";

import { generateTenantAwareJwt } from "../../utils/generate-tenant-aware-jwt";

export const POST = async (req: MedusaRequest, res: MedusaResponse) => {
  if (!req.auth_context?.auth_identity_id || !req.auth_context.actor_type) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const service = req.scope.resolve(Modules.AUTH);
  const authIdentity = await service.retrieveAuthIdentity(
    req.auth_context.auth_identity_id
  );

  const token = await generateTenantAwareJwt(req, {
    authIdentity,
    actorType: req.auth_context.actor_type,
  });

  return res.json({ token });
};
