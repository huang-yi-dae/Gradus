CREATE TABLE "provider_routing" (
  "id" text PRIMARY KEY NOT NULL,
  "search_order" jsonb,
  "model_order" jsonb,
  CONSTRAINT "provider_routing_singleton" CHECK ("id" = 'global')
);
