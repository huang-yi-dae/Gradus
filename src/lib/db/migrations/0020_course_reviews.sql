CREATE TABLE IF NOT EXISTS course_reviews (
  url text PRIMARY KEY,
  decision text NOT NULL CHECK (decision IN ('approved', 'rejected')),
  details jsonb,
  reviewed_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((decision = 'approved') = (details IS NOT NULL))
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS learning_resources_course_idx ON learning_resources (url)
  WHERE hits > 0;
