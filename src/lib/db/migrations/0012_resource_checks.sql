CREATE TABLE "resource_checks" (
  "user_id" varchar(128) NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "url" text NOT NULL,
  "task_id" uuid REFERENCES "tasks"("id") ON DELETE SET NULL,
  "status" text DEFAULT 'unknown' NOT NULL,
  "missing" boolean DEFAULT false NOT NULL,
  "evidence" text,
  "checked_at" timestamptz NOT NULL,
  "next_check_at" timestamptz NOT NULL,
  "last_alert_at" timestamptz,
  PRIMARY KEY ("user_id", "url")
);
--> statement-breakpoint
CREATE INDEX "resource_checks_due_idx" ON "resource_checks" ("next_check_at");
