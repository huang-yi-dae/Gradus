import { check, jsonb, pgTable, text } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import type { ModelProviderId, SearchProviderId } from "@/lib/provider-order";

export const providerRouting = pgTable("provider_routing", {
  id: text("id").primaryKey(),
  searchOrder: jsonb("search_order").$type<SearchProviderId[]>(),
  modelOrder: jsonb("model_order").$type<ModelProviderId[]>(),
}, table => [check("provider_routing_singleton", sql`${table.id} = 'global'`)]);
