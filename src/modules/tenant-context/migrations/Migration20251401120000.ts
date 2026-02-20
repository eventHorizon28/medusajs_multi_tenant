import { Migration } from '@mikro-orm/migrations';

export class Migration20250212120000 extends Migration {
  async up(): Promise<void> {
    console.log('Extending store table for multi-tenancy...');

    await this.execute(`
      -- Add multi-tenant fields to existing store table
      ALTER TABLE store 
        ADD COLUMN IF NOT EXISTS phone VARCHAR(15) UNIQUE,
        ADD COLUMN IF NOT EXISTS subdomain VARCHAR(50) UNIQUE,
        ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'active' NOT NULL;
      
      -- Add constraint for status
      ALTER TABLE store 
        ADD CONSTRAINT store_status_check 
        CHECK (status IN ('premium', 'active', 'suspended', 'trial', 'inactive'));
      
      -- Indexes
      CREATE INDEX IF NOT EXISTS idx_store_phone ON store(phone) WHERE phone IS NOT NULL;
      CREATE INDEX IF NOT EXISTS idx_store_subdomain ON store(subdomain) WHERE subdomain IS NOT NULL;
      CREATE INDEX IF NOT EXISTS idx_store_status ON store(status);

      COMMENT ON COLUMN store.phone IS 'Organization contact phone';
      COMMENT ON COLUMN store.subdomain IS 'Organization subdomain for custom domains';
      COMMENT ON COLUMN store.status IS 'Organization status: active, suspended, trial, inactive';
    `);

      
    //    -- Enable RLS on store (if not already enabled)
    //    -- ALTER TABLE store ENABLE ROW LEVEL SECURITY;
      
    //    -- RLS policy: users can only see their own store
    //    -- CREATE POLICY store_isolation_select ON store
    //    -- FOR SELECT TO PUBLIC
    //    -- USING (id::text = (SELECT current_setting('app.current_store', true)));
      
    // Update user table to reference store
    // await this.execute(`
    //   ALTER TABLE "user"
    //     ADD COLUMN IF NOT EXISTS store_id UUID REFERENCES store(id) ON DELETE CASCADE,
    //     ADD COLUMN IF NOT EXISTS role VARCHAR(50) DEFAULT 'member' NOT NULL;
 
    //   ALTER TABLE "user"
    //     ADD CONSTRAINT user_role_check 
    //     CHECK (role IN ('owner', 'admin', 'member', 'viewer'));
 
    //   CREATE INDEX IF NOT EXISTS idx_user_store_id ON "user"(store_id);
    //   CREATE INDEX IF NOT EXISTS idx_user_store_role ON "user"(store_id, role);
    // `);

    console.log('✓ Store table extended for multi-tenancy');
  }

  async down(): Promise<void> {
    await this.execute(`
      DROP POLICY IF EXISTS store_isolation_select ON store;
      DROP INDEX IF EXISTS idx_store_phone;
      DROP INDEX IF EXISTS idx_store_subdomain;
      DROP INDEX IF EXISTS idx_store_status;
      ALTER TABLE store DROP CONSTRAINT IF EXISTS store_status_check;
      ALTER TABLE store DROP COLUMN IF EXISTS status;
      ALTER TABLE store DROP COLUMN IF EXISTS subdomain;
      ALTER TABLE store DROP COLUMN IF EXISTS phone;
      
      DROP INDEX IF EXISTS idx_user_store_id;
      DROP INDEX IF EXISTS idx_user_store_role;
      ALTER TABLE "user" DROP CONSTRAINT IF EXISTS user_role_check;
      ALTER TABLE "user" DROP COLUMN IF EXISTS role;
      ALTER TABLE "user" DROP COLUMN IF EXISTS store_id;
    `);
  }
}