ALTER TABLE users ADD COLUMN IF NOT EXISTS use_learning_history boolean NOT NULL DEFAULT false;
--> statement-breakpoint
ALTER TABLE subtasks ADD COLUMN IF NOT EXISTS learning_method text
  CHECK (learning_method IN ('video','reading','worked_example','guided_practice','independent_practice','project','review'));
--> statement-breakpoint
ALTER TABLE subtasks ADD COLUMN IF NOT EXISTS experience text
  CHECK (experience IS NULL OR (experience IN ('liked','neutral','disliked') AND completed IS TRUE));
