ALTER TABLE learning_resources ADD COLUMN IF NOT EXISTS rating text
  CHECK (rating IN ('helpful', 'too_hard', 'outdated', 'ended'));
--> statement-breakpoint
ALTER TABLE learning_resources ADD COLUMN IF NOT EXISTS check_status text;
