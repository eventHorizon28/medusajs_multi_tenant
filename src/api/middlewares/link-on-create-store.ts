import {
  MedusaRequest,
  MedusaResponse,
  MedusaNextFunction,
} from "@medusajs/framework/http";
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils";

export type LinkOnCreateConfig = {
  responseKey?: string;
  moduleKey: string;
  moduleIdKey: string;
  extractEntityIds?: (body: any) => string[];
};

export type LinkOnCreateByPathConfig = LinkOnCreateConfig & {
  path: string;
  method?: string;
};

/**
 * Creates links for a single entity config.
 */
export function linkOnCreateStore(config: LinkOnCreateConfig) {
  return linkOnCreateStoreWithResolver(() => config);
}

/**
 * Creates links using one common middleware and a path+method config map.
 */
export function linkOnCreateStoreByPath(configs: LinkOnCreateByPathConfig[]) {
  const normalizedConfigs = configs.map((config) => ({
    ...config,
    path: normalizePath(config.path),
    method: (config.method || "POST").toUpperCase(),
  }));

  return linkOnCreateStoreWithResolver((req) => {
    const reqPath = normalizePath(req.path || "");
    const reqMethod = String(req.method || "").toUpperCase();

    return normalizedConfigs.find(
      (config) => config.path === reqPath && config.method === reqMethod
    );
  });
}

function linkOnCreateStoreWithResolver(
  resolveConfig: (req: MedusaRequest) => LinkOnCreateConfig | undefined
) {
  return async function (
    req: MedusaRequest,
    res: MedusaResponse,
    next: MedusaNextFunction
  ) {
    const originalJson = res.json.bind(res);

    res.json = (async (body: any) => {
      const config = resolveConfig(req);
      const storeId = req.store_id;

      if (!config || !storeId) {
        return originalJson(body);
      }

      const entityIds = config.extractEntityIds
        ? config.extractEntityIds(body)
        : extractEntityIdsFromResponse(body, config.responseKey, config.moduleIdKey);

      if (!entityIds.length) {
        return originalJson(body);
      }

      try {
        const link = req.scope.resolve(ContainerRegistrationKeys.LINK) as any;
        for (const entityId of entityIds) {
          await link.create({
            [config.moduleKey]: { [config.moduleIdKey]: entityId },
            [Modules.STORE]: { store_id: storeId },
          });
        }
      } catch (error: any) {
        const message = String(error?.message || "");
        const isDuplicate =
          message.includes("already exists") ||
          message.includes("duplicate key") ||
          message.includes("unique");

        if (!isDuplicate) {
          res.status(500);
          return originalJson({
            message: "Failed to create store link for created entity",
            details: message,
          });
        }
      }

      return originalJson(body);
    }) as typeof res.json;

    return next();
  };
}

function normalizePath(path: string): string {
  if (!path) {
    return "";
  }
  return path.length > 1 && path.endsWith("/") ? path.slice(0, -1) : path;
}

function extractEntityIdsFromResponse(
  body: any,
  responseKey: string | undefined,
  moduleIdKey: string
): string[] {
  if (!responseKey) {
    return [];
  }

  const value = body?.[responseKey];
  const entities = Array.isArray(value) ? value : value ? [value] : [];

  const ids = entities
    .map((item) => item?.[moduleIdKey] ?? item?.id)
    .filter((id): id is string => typeof id === "string" && id.length > 0);

  return Array.from(new Set(ids));
}
