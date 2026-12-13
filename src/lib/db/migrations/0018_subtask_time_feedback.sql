ALTER TABLE subtasks ADD COLUMN IF NOT EXISTS time_feedback text
  CHECK (time_feedback IS NULL OR (time_feedback IN ('faster', 'as_expected', 'slower') AND completed IS TRUE));
