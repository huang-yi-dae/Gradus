import { boolean, index, pgTable, primaryKey, text, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import type { ResourceCheckStatus } from "@/lib/resources/resource-check-state";
import { tasks } from "./tasks";
import { users } from "./users";

export const resourceChecks = pgTable("resource_checks", {
  userId: varchar("user_id", { length: 128 }).notNull().references(() => users.id, { onDelete: "cascade" }),
  url: text("url").notNull(),
  taskId: uuid("task_id").references(() => tasks.id, { onDelete: "set null" }),
  status: text("status").$type<ResourceCheckStatus>().notNull().default("unknown"),
  missing: boolean("missing").notNull().default(false),
  evidence: text("evidence"),
  checkedAt: timestamp("checked_at", { withTimezone: true }).notNull(),
  nextCheckAt: timestamp("next_check_at", { withTimezone: true }).notNull(),
  lastAlertAt: timestamp("last_alert_at", { withTimezone: true }),
}, (table) => [
  primaryKey({ columns: [table.userId, table.url] }),
  index("resource_checks_due_idx").on(table.nextCheckAt),
]);

export type ResourceCheck = typeof resourceChecks.$inferSelect;
