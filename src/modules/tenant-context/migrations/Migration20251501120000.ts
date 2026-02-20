import { Migration } from '@mikro-orm/migrations';

/**
 * Add store_id and role to user table
 * 
 * Links users to their store and adds role-based access control
 */
export class Migration20250218120001 extends Migration {
  async up(): Promise<void> {
    console.log('Adding store_id and role to user table...');

    await this.execute(`
      -- Add store_id with foreign key
      ALTER TABLE "user" 
        ADD COLUMN IF NOT EXISTS store_id TEXT
        REFERENCES store(id) ON DELETE CASCADE;
      
      -- Add role column
      ALTER TABLE "user"
        ADD COLUMN IF NOT EXISTS role VARCHAR(50) DEFAULT 'member' NOT NULL;
      
      -- Add constraint for valid roles
      ALTER TABLE "user"
        ADD CONSTRAINT user_role_check 
        CHECK (role IN ('owner', 'admin', 'member', 'viewer'));
      
      -- Indexes
      CREATE INDEX IF NOT EXISTS idx_user_store_id ON "user"(store_id);
      CREATE INDEX IF NOT EXISTS idx_user_role ON "user"(role);
      CREATE INDEX IF NOT EXISTS idx_user_store_role ON "user"(store_id, role);
      
      COMMENT ON COLUMN "user".store_id IS 'Store this user belongs to';
      COMMENT ON COLUMN "user".role IS 'User role: owner, admin, member, or viewer';
    `);

    console.log('✓ Added store_id and role to user table');
  }

  async down(): Promise<void> {
    console.log('Removing store_id and role from user table...');

    await this.execute(`
      DROP INDEX IF EXISTS idx_user_store_id;
      DROP INDEX IF EXISTS idx_user_role;
      DROP INDEX IF EXISTS idx_user_store_role;
      ALTER TABLE "user" DROP CONSTRAINT IF EXISTS user_role_check;
      ALTER TABLE "user" DROP COLUMN IF EXISTS role;
      ALTER TABLE "user" DROP COLUMN IF EXISTS store_id;
    `);

    console.log('✓ Removed store_id and role from user table');
  }
}