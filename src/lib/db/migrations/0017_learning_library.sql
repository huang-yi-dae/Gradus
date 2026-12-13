CREATE TABLE IF NOT EXISTS learning_resources (
  user_id varchar(128) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  url text NOT NULL,
  title text NOT NULL,
  platform text NOT NULL,
  kind text NOT NULL,
  first_verified_at timestamptz NOT NULL DEFAULT now(),
  last_verified_at timestamptz NOT NULL,
  checked_at timestamptz NOT NULL,
  usable boolean NOT NULL,
  hits integer NOT NULL DEFAULT 1,
  PRIMARY KEY (user_id, url)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS learning_resources_recent_idx ON learning_resources (user_id, last_verified_at);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS learning_route_snapshots (
  first_step_id uuid PRIMARY KEY,
  task_id uuid NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  steps jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS learning_routes_task_idx ON learning_route_snapshots (task_id, created_at);
