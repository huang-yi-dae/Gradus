CREATE TABLE IF NOT EXISTS "ai_call_logs" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "user_id" varchar(128),
  "kind" text NOT NULL,
  "route" text,
  "provider" varchar(32) NOT NULL,
  "vendor" varchar(64),
  "model" varchar(128),
  "status" varchar(16) DEFAULT 'ok' NOT NULL,
  "error_code" varchar(64),
  "prompt_tokens" integer DEFAULT 0 NOT NULL,
  "cached_tokens" integer DEFAULT 0 NOT NULL,
  "completion_tokens" integer DEFAULT 0 NOT NULL,
  "latency_ms" integer DEFAULT 0 NOT NULL,
  "result_count" integer
);

CREATE INDEX IF NOT EXISTS "ai_call_logs_created_idx" ON "ai_call_logs" ("created_at");
CREATE INDEX IF NOT EXISTS "ai_call_logs_user_created_idx" ON "ai_call_logs" ("user_id", "created_at");
CREATE INDEX IF NOT EXISTS "ai_call_logs_kind_created_idx" ON "ai_call_logs" ("kind", "created_at");
