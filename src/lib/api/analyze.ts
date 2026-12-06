"use client";

// /api/tasks/:id/analyze typed client（审计 §4.4：消灭 use-analysis-runner 的 request 半绕过）。
// 流水线是长请求，必须支持 AbortSignal；网络/取消等错误由 apiFetch 归一到
// ApiResult，这里原样返回给 runner 的阶段机分支。

import type { PlanningBrief } from "@/lib/ai/planning-brief";
import { ANALYZE_EVENT_CONTENT_TYPE, ANALYZE_STAGES, type AnalyzeStage } from "@/lib/ai/analyze-errors";
import { apiFetch } from "@/lib/api/result";
import type { Subtask } from "@/lib/db/schema";

export interface AnalyzeResultPayload {
  taskName?: string;
  rawInput?: string;
  subtasks?: Subtask[];
  totalDays?: number;
  startDate?: string;
  planningBrief?: PlanningBrief;
}

export interface AnalyzeEnvelope {
  ok: boolean;
  error?: string;
  result?: AnalyzeResultPayload;
  code?: string;
  stage?: AnalyzeStage;
  retryable?: boolean;
  kind?: "clarification" | "plan";
  taskId?: string;
  questions?: string[];
  brief?: PlanningBrief;
}

export type AnalyzeOutcome =
  | { ok: true; kind: "plan"; result: AnalyzeResultPayload }
  | { ok: true; kind: "clarification"; taskId: string; questions: string[]; brief: PlanningBrief }
  | { ok: false; message: string; failure?: { code: string; stage: AnalyzeStage; retryable: boolean } };

export async function postAnalyze(
  taskId: string,
  options: { adjustment?: string; answers?: Record<string, string>; signal?: AbortSignal; onStage?: (stage: AnalyzeStage) => void } = {},
): Promise<AnalyzeOutcome> {
  const { adjustment, answers, signal, onStage } = options;
  const res = await apiFetch<AnalyzeEnvelope>(`/api/tasks/${taskId}/analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: ANALYZE_EVENT_CONTENT_TYPE },
    body: JSON.stringify({ adjustment, answers }),
    signal,
  }, (response) => readAnalyzeResponse(response, onStage));
  if (!res.ok) {
    return res.kind === "aborted"
      ? { ok: false, message: "请求已取消" }
      : {
          ok: false,
          message: res.kind === "http" && (!res.data || typeof res.data !== "object")
            ? `AI 请求失败（HTTP ${res.status}），请稍后重试。` : res.message,
          failure: parseFailure(res.data),
        };
  }
  if (res.data.ok && res.data.kind === "clarification" && res.data.taskId === taskId
    && res.data.brief && Array.isArray(res.data.questions) && res.data.questions.every((q) => typeof q === "string")) {
    return { ok: true, kind: "clarification", taskId, questions: res.data.questions, brief: res.data.brief };
  }
  if (!res.data.ok || !res.data.result) {
    return { ok: false, message: res.data.error || "AI 分析未返回有效结果，请稍后重试", failure: parseFailure(res.data) };
  }
  return { ok: true, kind: "plan", result: res.data.result };
}

async function readAnalyzeResponse(response: Response, onStage?: (stage: AnalyzeStage) => void): Promise<AnalyzeEnvelope> {
  if (!response.headers.get("content-type")?.startsWith(ANALYZE_EVENT_CONTENT_TYPE)) return response.json();
  const reader = response.body?.pipeThrough(new TextDecoderStream()).getReader();
  let pending = "";
  try {
    while (reader) {
      const { done, value } = await reader.read();
      if (done) break;
      const lines = (pending + value).split("\n");
      pending = lines.pop() ?? "";
      for (const line of lines) {
        if (!line.trim()) continue;
        const event = JSON.parse(line);
        if (event?.type === "stage" && ANALYZE_STAGES.includes(event.stage)) onStage?.(event.stage);
        if (event?.type === "result" && typeof event.data?.ok === "boolean") return event.data;
      }
    }
  } catch {
    // A broken transfer is handled like an EOF before the final event.
  } finally {
    if (reader) {
      await reader.cancel().catch(() => {});
      reader.releaseLock();
    }
  }
  return { ok: false, error: "规划连接已中断，请重试。" };
}

function parseFailure(data: unknown) {
  if (!data || typeof data !== "object") return undefined;
  const { code, stage, retryable } = data as Partial<AnalyzeEnvelope>;
  if (typeof code !== "string" || !stage || !ANALYZE_STAGES.includes(stage) || typeof retryable !== "boolean")
    return undefined;
  return { code, stage, retryable };
}