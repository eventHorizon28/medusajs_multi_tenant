// src/api/middlewares/require-role.ts
import {
  MedusaRequest,
  MedusaResponse,
  MedusaNextFunction,
} from "@medusajs/framework/http";

/**
 * Middleware to require specific roles.
 * Use after adminStoreContext.
 */
export function requireRole(...allowedRoles: string[]) {
  return (req: MedusaRequest, res: MedusaResponse, next: MedusaNextFunction) => {
    const rawCandidates = [req.originalUrl, req.path, req.baseUrl, req.url].filter(
      Boolean
    ) as string[];

    const normalizedCandidates = rawCandidates.map((p) =>
      p.split("?")[0].replace(/\/+$/, "")
    );

    // Admin UI calls this route post-login to resolve the current user.
    if (
      normalizedCandidates.some(
        (p) => p.endsWith("/admin/users/me") || p.endsWith("/users/me")
      )
    ) {
      return next();
    }

    const userRole = req.user_role;

    if (!userRole || !allowedRoles.includes(userRole)) {
      return res.status(403).json({
        message: `Required role: ${allowedRoles.join(" or ")}`,
      });
    }

    return next();
  };
}
