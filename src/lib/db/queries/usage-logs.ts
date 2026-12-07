import { sql, type SQL } from "drizzle-orm";
import { db } from "../client";

/**
 * 后台用量报表的读取层。
 *
 * 全部走聚合 SQL：调用量本身会很大，逐行取回来再算不现实。
 * 维度固定为 day / provider / model / user / kind，够回答「谁、什么时候、
 * 用哪个来源、跑了多少、缓存命中多少」。
 */

export type UsageGroupBy = "day" | "provider" | "model" | "user" | "kind";

export interface UsageFilter {
  from?: Date;
  to?: Date;
  kind?: string;
  provider?: string;
  userId?: string;
  groupBy?: UsageGroupBy;
  limit?: number;
}

export interface UsageTotals {
  calls: number;
  failures: number;
  empties: number;
  promptTokens: number;
  cachedTokens: number;
  completionTokens: number;
  avgLatencyMs: number;
}

export interface UsageGroupRow {
  key: string;
  calls: number;
  failures: number;
  promptTokens: number;
  cachedTokens: number;
  completionTokens: number;
}

export interface UsageRow {
  id: string;
  createdAt: string;
  userId: string | null;
  kind: string;
  route: string | null;
  provider: string;
  vendor: string | null;
  model: string | null;
  status: string;
  errorCode: string | null;
  promptTokens: number;
  cachedTokens: number;
  completionTokens: number;
  latencyMs: number;
  resultCount: number | null;
}

export interface UsageReport {
  totals: UsageTotals;
  groups: UsageGroupRow[];
  rows: UsageRow[];
}

const GROUP_EXPRESSION: Record<UsageGroupBy, SQL> = {
  day: sql`to_char(date_trunc('day', created_at), 'YYYY-MM-DD')`,
  provider: sql`provider`,
  model: sql`coalesce(model, '(未指定)')`,
  user: sql`coalesce(user_id, '(匿名)')`,
  kind: sql`kind`,
};

function whereClause(filter: UsageFilter): SQL {
  const parts: SQL[] = [sql`1 = 1`];
  if (filter.from) parts.push(sql`created_at >= ${filter.from}`);
  if (filter.to) parts.push(sql`created_at < ${filter.to}`);
  if (filter.kind) parts.push(sql`kind = ${filter.kind}`);
  if (filter.provider) parts.push(sql`provider = ${filter.provider}`);
  if (filter.userId) parts.push(sql`user_id = ${filter.userId}`);
  return sql.join(parts, sql` AND `);
}

export async function readUsageReport(filter: UsageFilter = {}): Promise<UsageReport> {
  const where = whereClause(filter);
  const groupBy = filter.groupBy ?? "day";
  const limit = Math.min(Math.max(filter.limit ?? 50, 1), 500);

  const [totalsRow] = await db.execute(sql`
    SELECT
      count(*)::int AS calls,
      count(*) FILTER (WHERE status = 'error')::int AS failures,
      count(*) FILTER (WHERE status = 'empty')::int AS empties,
      coalesce(sum(prompt_tokens), 0)::int AS prompt_tokens,
      coalesce(sum(cached_tokens), 0)::int AS cached_tokens,
      coalesce(sum(completion_tokens), 0)::int AS completion_tokens,
      coalesce(round(avg(latency_ms)), 0)::int AS avg_latency_ms
    FROM ai_call_logs
    WHERE ${where}
  `) as Array<Record<string, unknown>>;

  const groups = await db.execute(sql`
    SELECT
      ${GROUP_EXPRESSION[groupBy]} AS key,
      count(*)::int AS calls,
      count(*) FILTER (WHERE status <> 'ok')::int AS failures,
      coalesce(sum(prompt_tokens), 0)::int AS prompt_tokens,
      coalesce(sum(cached_tokens), 0)::int AS cached_tokens,
      coalesce(sum(completion_tokens), 0)::int AS completion_tokens
    FROM ai_call_logs
    WHERE ${where}
    GROUP BY 1
    ORDER BY 1 DESC
    LIMIT ${limit}
  `) as Array<Record<string, unknown>>;

  const rows = await db.execute(sql`
    SELECT id, created_at, user_id, kind, route, provider, vendor, model, status,
           error_code, prompt_tokens, cached_tokens, completion_tokens, latency_ms, result_count
    FROM ai_call_logs
    WHERE ${where}
    ORDER BY created_at DESC
    LIMIT ${limit}
  `) as Array<Record<string, unknown>>;

  return {
    totals: {
      calls: Number(totalsRow?.calls ?? 0),
      failures: Number(totalsRow?.failures ?? 0),
      empties: Number(totalsRow?.empties ?? 0),
      promptTokens: Number(totalsRow?.prompt_tokens ?? 0),
      cachedTokens: Number(totalsRow?.cached_tokens ?? 0),
      completionTokens: Number(totalsRow?.completion_tokens ?? 0),
      avgLatencyMs: Number(totalsRow?.avg_latency_ms ?? 0),
    },
    groups: groups.map((row) => ({
      key: String(row.key ?? ""),
      calls: Number(row.calls ?? 0),
      failures: Number(row.failures ?? 0),
      promptTokens: Number(row.prompt_tokens ?? 0),
      cachedTokens: Number(row.cached_tokens ?? 0),
      completionTokens: Number(row.completion_tokens ?? 0),
    })),
    rows: rows.map((row) => ({
      id: String(row.id),
      createdAt: new Date(row.created_at as string | Date).toISOString(),
      userId: (row.user_id as string | null) ?? null,
      kind: String(row.kind),
      route: (row.route as string | null) ?? null,
      provider: String(row.provider),
      vendor: (row.vendor as string | null) ?? null,
      model: (row.model as string | null) ?? null,
      status: String(row.status),
      errorCode: (row.error_code as string | null) ?? null,
      promptTokens: Number(row.prompt_tokens ?? 0),
      cachedTokens: Number(row.cached_tokens ?? 0),
      completionTokens: Number(row.completion_tokens ?? 0),
      latencyMs: Number(row.latency_ms ?? 0),
      resultCount: row.result_count === null || row.result_count === undefined ? null : Number(row.result_count),
    })),
  };
}
