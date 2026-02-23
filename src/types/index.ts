// src/types/index.ts
declare module "@medusajs/medusa" {
  interface MedusaRequest {
    store_id?: string;
    user_role?: string;
  }
}

export {};