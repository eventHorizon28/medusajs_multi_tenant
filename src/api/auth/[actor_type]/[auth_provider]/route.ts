import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { MedusaError, Modules } from "@medusajs/framework/utils";

import {
  buildAuthData,
  generateTenantAwareJwt,
} from "../../utils/generate-tenant-aware-jwt";

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const { actor_type, auth_provider } = req.params;

  const service = req.scope.resolve(Modules.AUTH);
  const authData = buildAuthData(req) as any;

  const { success, error, authIdentity, location } = await service.authenticate(
    auth_provider,
    authData
  );

  if (location) {
    return res.status(200).json({ location });
  }

  if (success && authIdentity) {
    const token = await generateTenantAwareJwt(req, {
      authIdentity,
      actorType: actor_type,
      authProvider: auth_provider,
    });

    return res.status(200).json({ token });
  }

  throw new MedusaError(
    MedusaError.Types.UNAUTHORIZED,
    error || "Authentication failed"
  );
};

export const POST = async (req: MedusaRequest, res: MedusaResponse) => {
  await GET(req, res);
};
