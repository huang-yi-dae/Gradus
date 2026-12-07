import { index, integer, pgTable, text, timestamp, uuid, varchar } from "drizzle-orm/pg-core";

/**
 * 每一次外部调用的落库记录（模型 + 检索）。
 *
 * 只记用量和元信息，不记 prompt 正文：查询时按时间、服务商、模型、用户聚合，
 * 用来回答「这个月谁用了多少、缓存命中多少、哪个来源失败最多」。
 */
export type UsageKind = "planning_chat" | "analyze" | "search" | "other";

export const usageLogs = pgTable("ai_call_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  /** 触发这次调用的用户；系统任务没有用户时为空 */
  userId: varchar("user_id", { length: 128 }),
  kind: text("kind").$type<UsageKind>().notNull(),
  /** 发起调用的接口路径，便于定位是哪条链路在花配额 */
  route: text("route"),
  /** 模型来源或检索来源，取值同 provider-order 的 id */
  provider: varchar("provider", { length: 32 }).notNull(),
  /** 服务商，例如 google / deepseek / volcengine / tencent */
  vendor: varchar("vendor", { length: 64 }),
  model: varchar("model", { length: 128 }),
  /** ok / error / empty（检索没拿到可信结果） */
  status: varchar("status", { length: 16 }).notNull().default("ok"),
  errorCode: varchar("error_code", { length: 64 }),
  promptTokens: integer("prompt_tokens").notNull().default(0),
  cachedTokens: integer("cached_tokens").notNull().default(0),
  completionTokens: integer("completion_tokens").notNull().default(0),
  latencyMs: integer("latency_ms").notNull().default(0),
  /** 检索返回条数；模型调用为空 */
  resultCount: integer("result_count"),
}, (table) => [
  index("ai_call_logs_created_idx").on(table.createdAt),
  index("ai_call_logs_user_created_idx").on(table.userId, table.createdAt),
  index("ai_call_logs_kind_created_idx").on(table.kind, table.createdAt),
]);

export type UsageLog = typeof usageLogs.$inferSelect;
export type NewUsageLog = typeof usageLogs.$inferInsert;
