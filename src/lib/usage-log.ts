import { db } from "@/lib/db/client";
import { usageLogs, type UsageKind } from "@/lib/db/schema/usage-logs";
import { resolveVendor } from "@/lib/usage-vendor";

export { resolveVendor };

/**
 * 外部调用用量记录（模型 + 检索）。
 *
 * 原则：记录永远不能影响主流程。写库失败只打一条 warn，调用方不需要 await，
 * 也不需要处理异常。
 */

export interface UsageContext {
  kind: UsageKind;
  /** 触发这次调用的用户；没有用户（定时任务等）时留空 */
  userId?: string | null;
  /** 接口路径，例如 /api/planning/chat */
  route?: string;
}

export interface UsageNumbers {
  promptTokens?: number;
  cachedTokens?: number;
  completionTokens?: number;
}

export interface UsageEntry {
  context: UsageContext;
  /** 模型来源或检索来源，取值同 provider-order 的 id */
  provider: string;
  model?: string | null;
  /** 不传时按 provider 推断 */
  vendor?: string | null;
  status?: "ok" | "error" | "empty";
  errorCode?: string | null;
  usage?: UsageNumbers | null;
  latencyMs?: number;
  resultCount?: number | null;
}

/** 记一条用量；调用方直接调用即可，不要 await。 */
export function recordUsage(entry: UsageEntry): void {
  void persist(entry);
}

async function persist(entry: UsageEntry): Promise<void> {
  try {
    await db.insert(usageLogs).values({
      userId: entry.context.userId ?? null,
      kind: entry.context.kind,
      route: entry.context.route ?? null,
      provider: entry.provider,
      vendor: entry.vendor ?? resolveVendor(entry.provider),
      model: entry.model ?? null,
      status: entry.status ?? "ok",
      errorCode: entry.errorCode ?? null,
      promptTokens: Math.max(0, Math.round(entry.usage?.promptTokens ?? 0)),
      cachedTokens: Math.max(0, Math.round(entry.usage?.cachedTokens ?? 0)),
      completionTokens: Math.max(0, Math.round(entry.usage?.completionTokens ?? 0)),
      latencyMs: Math.max(0, Math.round(entry.latencyMs ?? 0)),
      resultCount: entry.resultCount ?? null,
    });
  } catch (error) {
    console.warn("[usage] 用量记录写入失败", error instanceof Error ? error.message : error);
  }
}
