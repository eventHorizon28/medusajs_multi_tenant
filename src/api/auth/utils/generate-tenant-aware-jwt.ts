import { MedusaRequest } from "@medusajs/framework/http";
import {
  ContainerRegistrationKeys,
  generateJwtToken,
} from "@medusajs/framework/utils";

type AuthIdentity = {
  id?: string;
  app_metadata?: Record<string, unknown> | null;
  provider_identities?: Array<{
    provider?: string;
    user_metadata?: Record<string, unknown>;
    entity_id?: string;
  }>;
};

export function buildAuthData(req: MedusaRequest) {
  const headers = Object.entries(req.headers).reduce<Record<string, string>>(
    (acc, [key, value]) => {
      if (Array.isArray(value)) {
        if (value[0]) {
          acc[key] = value[0];
        }
      } else if (typeof value === "string") {
        acc[key] = value;
      }
      return acc;
    },
    {}
  );

  return {
    url: req.url,
    headers,
    query: req.query as Record<string, any>,
    body: req.body,
    protocol: req.protocol,
  };
}

export async function generateTenantAwareJwt(
  req: MedusaRequest,
  {
    authIdentity,
    actorType,
    authProvider,
  }: {
    authIdentity: AuthIdentity;
    actorType: string;
    authProvider?: string;
  }
): Promise<string> {
  const { http } = req.scope.resolve(ContainerRegistrationKeys.CONFIG_MODULE).projectConfig;
  const entityIdKey = `${actorType}_id`;

  const providerIdentity = authProvider
    ? authIdentity?.provider_identities?.find(
        (identity) => identity.provider === authProvider
      )
    : undefined;

  const appMetadata: Record<string, unknown> = {
    ...(authIdentity?.app_metadata ?? {}),
  };

  let actorId = appMetadata[entityIdKey] as string | undefined;
  if (!actorId && providerIdentity?.entity_id) {
    actorId = providerIdentity.entity_id;
  }

  if (actorId) {
    appMetadata[entityIdKey] = actorId;
  }

  return generateJwtToken(
    {
      actor_id: actorId ?? "",
      actor_type: actorType,
      auth_identity_id: authIdentity?.id ?? "",
      app_metadata: appMetadata,
      user_metadata: providerIdentity?.user_metadata ?? {},
    },
    {
      secret: http.jwtSecret,
      expiresIn: http.jwtExpiresIn,
      jwtOptions: http.jwtOptions,
    }
  );
}
