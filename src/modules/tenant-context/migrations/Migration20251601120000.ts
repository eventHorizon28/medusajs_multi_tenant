import { Migration } from '@mikro-orm/migrations';

/**
 * Add store_id column to all Medusa core tables
 * 
 * This enables application-level multi-tenant filtering.
 * NO RLS policies - filtering happens in application code.
 */
export class Migration20250218120002 extends Migration {
  async up(): Promise<void> {
    // List of all core Medusa tables that need store isolation
    const tables = [
      // Core entities
      'product',
      'product_variant',
      'product_option',
      'product_option_value',
      'product_type',
      'product_collection',
      'product_category',
      'product_tag',
      'image',

      // Customer & Auth
      'customer',
      'customer_group',
      'customer_address',
      'invite',

      // Orders & Cart
      'order',
      'cart',
      'line_item',
      'order_change',
      'order_claim',
      'order_edit',
      'return',
      'return_item',
      'return_reason',

      // Payments
      'payment_collection',
      'payment',
      'refund',

      // Fulfillment & Shipping
      'fulfillment',
      'fulfillment_item',
      'fulfillment_set',
      'shipping_option',
      'shipping_profile',
      'shipping_method',

      // Inventory
      'inventory_item',
      'inventory_level',
      'reservation_item',
      'stock_location',

      // Sales Channels
      'sales_channel',

      // Regions
      'region',
      'currency',

      // Pricing
      'price_list',
      'price_set',
      'price',
      'money_amount',

      // Promotions
      'promotion',
      'campaign',
      'discount',

      // API & Auth
      'api_key',
      'publishable_api_key',

      // Notifications
      'notification',

      // Workflows
      'workflow_execution'
    ];

    console.log('Adding store_id column to all tables...');

    for (const table of tables) {
      try {
        await this.execute(`
          DO $$ 
          BEGIN
            -- Check if table exists
            IF EXISTS (
              SELECT 1 FROM information_schema.tables
              WHERE table_schema = 'public' AND table_name = '${table}'
            ) THEN
              -- Check if column doesn't exist
              IF NOT EXISTS (
                SELECT 1 FROM information_schema.columns 
                WHERE table_schema = 'public' 
                AND table_name = '${table}' 
                AND column_name = 'store_id'
              ) THEN
                -- Add column with foreign key (TEXT type to match Medusa's store.id)
                ALTER TABLE "${table}" 
                  ADD COLUMN store_id TEXT 
                  REFERENCES store(id) ON DELETE CASCADE;
                
                -- Create index for filtering performance
                CREATE INDEX idx_${table}_store_id ON "${table}"(store_id);
                
                RAISE NOTICE 'Added store_id to table: ${table}';
              ELSE
                RAISE NOTICE 'Column store_id already exists in: ${table}';
              END IF;
            ELSE
              RAISE NOTICE 'Table does not exist: ${table}';
            END IF;
          END $$;
        `);
      } catch (error) {
        console.log(`Warning: Could not process table ${table}: ${error}`);
      }
    }

    console.log('✓ store_id column added to all tables');
  }

  async down(): Promise<void> {
    const tables = [
      'product',
      'product_variant',
      'product_option',
      'product_option_value',
      'product_type',
      'product_collection',
      'product_category',
      'product_tag',
      'image',
      'customer',
      'customer_group',
      'customer_address',
      'invite',
      'order',
      'cart',
      'line_item',
      'order_change',
      'order_claim',
      'order_edit',
      'return',
      'return_item',
      'return_reason',
      'payment_collection',
      'payment',
      'refund',
      'fulfillment',
      'fulfillment_item',
      'fulfillment_set',
      'shipping_option',
      'shipping_profile',
      'shipping_method',
      'inventory_item',
      'inventory_level',
      'reservation_item',
      'stock_location',
      'sales_channel',
      'region',
      'currency',
      'price_list',
      'price_set',
      'price',
      'money_amount',
      'promotion',
      'campaign',
      'discount',
      'api_key',
      'publishable_api_key',
      'notification',
      'workflow_execution'
    ];

    console.log('WARNING: Removing store_id columns (data will be lost)');

    for (const table of tables) {
      try {
        await this.execute(`
          DO $$
          BEGIN
            IF EXISTS (
              SELECT 1 FROM information_schema.columns 
              WHERE table_name = '${table}' AND column_name = 'store_id'
            ) THEN
              DROP INDEX IF EXISTS idx_${table}_store_id;
              ALTER TABLE "${table}" DROP COLUMN store_id;
              RAISE NOTICE 'Removed store_id from: ${table}';
            END IF;
          END $$;
        `);
      } catch (error) {
        console.log(`Warning: Could not rollback table ${table}: ${error}`);
      }
    }

    console.log('✓ store_id rollback completed');
  }
}