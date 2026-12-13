import { boolean, index, integer, jsonb, pgTable, primaryKey, text, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { users } from "./users";
import type { ResourceRating } from "@/lib/resources/resource-rating";
import type { CourseDetails } from "@/lib/resources/course-review-policy";
import { sql } from "drizzle-orm";
import { tasks, type Subtask } from "./tasks";

export const learningResources = pgTable("learning_resources", {
  userId: varchar("user_id", { length: 128 }).notNull().references(() => users.id, { onDelete: "cascade" }),
  url: text("url").notNull(),
  title: text("title").notNull(),
  platform: text("platform").notNull(),
  kind: text("kind").notNull(),
  firstVerifiedAt: timestamp("first_verified_at", { withTimezone: true }).notNull().defaultNow(),
  lastVerifiedAt: timestamp("last_verified_at", { withTimezone: true }).notNull(),
  checkedAt: timestamp("checked_at", { withTimezone: true }).notNull(),
  usable: boolean("usable").notNull(),
  rating: text("rating").$type<ResourceRating>(),
  checkStatus: text("check_status"),
  hits: integer("hits").notNull().default(1),
}, (t) => [
  primaryKey({ columns: [t.userId, t.url] }),
  index("learning_resources_recent_idx").on(t.userId, t.lastVerifiedAt),
  index("learning_resources_course_idx").on(t.url).where(sql`hits > 0`),
]);

export const courseReviews = pgTable("course_reviews", {
  url: text("url").primaryKey(),
  decision: text("decision").$type<"approved" | "rejected">().notNull(),
  details: jsonb("details").$type<CourseDetails>(),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }).notNull().defaultNow(),
});

type RouteStep = Pick<Subtask, "sortOrder" | "title" | "topic" | "startDay" | "durationDays" | "deepWorkHours" | "bloomLevel">
  & { id?: string; learningMethod?: Subtask["learningMethod"] };
export type StepProgress = Pick<Subtask, "id" | "sortOrder" | "startDay" | "completed" | "timeFeedback"> & {
  completedAt: string | null;
  experience?: Subtask["experience"];
};
export type RouteAdjustment = { stepId: string; fromDay: number; toDay: number; at: string };

// 同一批次重试交付时，第一步 ID 不变。路线跟随任务的所有权与删除生命周期。
export const learningRoutes = pgTable("learning_route_snapshots", {
  firstStepId: uuid("first_step_id").primaryKey(),
  taskId: uuid("task_id").notNull().references(() => tasks.id, { onDelete: "cascade" }),
  steps: jsonb("steps").$type<RouteStep[]>().notNull(),
  finalProgress: jsonb("final_progress").$type<StepProgress[]>(),
  replacedAt: timestamp("replaced_at", { withTimezone: true }),
  replacedBy: uuid("replaced_by"),
  adjustments: jsonb("adjustments").$type<RouteAdjustment[]>().notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("learning_routes_task_idx").on(t.taskId, t.createdAt)]);
