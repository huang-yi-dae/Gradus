ALTER TABLE learning_route_snapshots
  ADD COLUMN IF NOT EXISTS final_progress jsonb,
  ADD COLUMN IF NOT EXISTS replaced_at timestamptz,
  ADD COLUMN IF NOT EXISTS replaced_by uuid,
  ADD COLUMN IF NOT EXISTS adjustments jsonb NOT NULL DEFAULT '[]'::jsonb;
