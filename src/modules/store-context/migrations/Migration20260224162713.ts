import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20260224162713 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "store_context" drop constraint if exists "store_context_store_id_unique";`);
    this.addSql(`create table if not exists "store_context" ("id" text not null, "store_id" text not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "store_context_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_store_context_store_id_unique" ON "store_context" ("store_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_store_context_store_id" ON "store_context" ("store_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_store_context_deleted_at" ON "store_context" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "store_context" cascade;`);
  }

}
