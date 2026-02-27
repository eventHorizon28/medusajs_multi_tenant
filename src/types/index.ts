// src/types/index.ts
declare module "@medusajs/framework/http" {
  interface MedusaRequest {
    store_id?: string;
    user_role?: string;
    auth_context?: {
      actor_id: string;
      actor_type: string;
      auth_identity_id: string;
      app_metadata?: Record<string, unknown>;
    };
  }
}

export {};
