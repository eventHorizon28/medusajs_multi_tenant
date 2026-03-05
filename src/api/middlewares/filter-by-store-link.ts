import {
  MedusaRequest,
  MedusaResponse,
  MedusaNextFunction,
} from "@medusajs/framework/http";
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils";

type StoreReadFilterConfig = {
  path: string;
  method?: string;
  moduleKey: string;
  moduleIdKey: string;
  filterField?: string;
};

export function filterByStoreLink(configs: StoreReadFilterConfig[]) {
  const normalized = configs.map((config) => ({
    ...config,
    path: normalizePath(config.path),
    method: (config.method || "GET").toUpperCase(),
    filterField: config.filterField || "id",
  }));

  return async function (
    req: MedusaRequest,
    _res: MedusaResponse,
    next: MedusaNextFunction
  ) {
    const storeId = req.store_id;
    if (!storeId) {
      return next();
    }

    const path = normalizePath(req.path || "");
    const method = String(req.method || "").toUpperCase();
    const config = normalized.find(
      (item) => item.path === path && item.method === method
    );

    if (!config) {
      return next();
    }

    try {
      const link = req.scope.resolve(ContainerRegistrationKeys.LINK) as any;
      const linkModule = link.getLinkModule(
        config.moduleKey,
        config.moduleIdKey,
        Modules.STORE,
        "store_id"
      );

      if (!linkModule) {
        return next();
      }

      const rows = (await linkModule.list(
        { store_id: storeId },
        { select: [config.moduleIdKey] }
      )) as Array<Record<string, string>>;

      const allowedIds = Array.from(
        new Set(
          rows
            .map((row) => row?.[config.moduleIdKey])
            .filter((id): id is string => typeof id === "string" && id.length > 0)
        )
      );

      req.filterableFields = req.filterableFields || {};
      const field = config.filterField;
      const existing = req.filterableFields[field];

      if (!allowedIds.length) {
        req.filterableFields[field] = ["__no_store_match__"];
        return next();
      }

      if (!existing) {
        req.filterableFields[field] = allowedIds;
        return next();
      }

      const existingList = Array.isArray(existing) ? existing : [existing];
      req.filterableFields[field] = existingList.filter((id: string) =>
        allowedIds.includes(id)
      );

      return next();
    } catch {
      return next();
    }
  };
}

function normalizePath(path: string): string {
  if (!path) {
    return "";
  }
  return path.length > 1 && path.endsWith("/") ? path.slice(0, -1) : path;
}
