ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "status" varchar(16) DEFAULT 'active' NOT NULL;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "banned_at" timestamp;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "banned_reason" text;
