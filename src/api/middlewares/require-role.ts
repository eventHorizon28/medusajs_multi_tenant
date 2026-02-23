// src/api/middleware/require-role.ts
import { MedusaRequest, MedusaResponse, MedusaNextFunction } from "@medusajs/medusa";

/**
 * Middleware to require specific roles
 * Use after adminStoreContext
 */
export function requireRole(...allowedRoles: string[]) {
  return (req: MedusaRequest, res: MedusaResponse, next: MedusaNextFunction) => {
    const userRole = req.user_role;

    if (!userRole || !allowedRoles.includes(userRole)) {
      return res.status(403).json({
        message: `Required role: ${allowedRoles.join(" or ")}`
      });
    }

    next();
  };
}