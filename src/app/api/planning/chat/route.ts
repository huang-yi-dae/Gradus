import { NextRequest, NextResponse } from "next/server";

import { appAi } from "@/lib/ai-client";
import {
  normalizePlanningChatMessages,
  parsePlanningChatReply,
  planningChatCompletionMessages,
} from "@/lib/ai/planning-chat";
import { requireAuth } from "@/lib/auth";
import { enforceRateLimit } from "@/lib/rate-limit";
import { recordUsage } from "@/lib/usage-log";
import { aiTimeout, withinAiDeadline } from "@/lib/ai/call-policy";

/**
 * 新建任务里的对话澄清（PlanChat）。
 *
 * 只做一件事：吃一段对话历史，回一句话（必要时再抛一个问题）或一条收敛好的目标。
 *   · 不写库、不建任务、不排期、不搜资源
 *   · 不扣规划次数（和既有的 clarification 口径一致：问清楚不算一次规划）
 *   · 收敛出的 goal 由前端回填到新建任务输入框，用户确认后仍走原来的 /analyze
 *
 * AI 未配置、超时、返回乱码都不抛 5xx：前端据此退回手写目标，不阻断建任务。
 */

const AI_TIMEOUT_MS = 30_000;
const MAX_TOKENS = 700;

export async function POST(request: NextRequest) {
  const auth = await requireAuth(request);
  if (!auth.ok) return auth.response;

  const limited = enforceRateLimit(`planning:chat:${auth.user.id}`, 20, 60_000);
  if (limited) return limited;

  const body = (await request.json().catch(() => null)) as
    | { messages?: unknown; finalize?: unknown }
    | null;
  const history = normalizePlanningChatMessages(body?.messages);
  const finalize = body?.finalize === true;
  // 收口请求是在 AI 最后一问之后发起的，此时历史末条是 assistant，也算合法
  const lastRole = history[history.length - 1]?.role;
  if (!history.length || (lastRole !== "user" && !finalize)) {
    return NextResponse.json(
      { ok: false, error: "请先说说你想学什么" },
      { status: 400 },
    );
  }

  // 用 Promise.race 包住 provider 调用：即使上游忽略 abort，也能在 30 秒内把明确错误还给前端。
  const deadline = aiTimeout(request.signal, AI_TIMEOUT_MS);
  const startedAt = Date.now();
  const usageContext = { kind: "planning_chat" as const, userId: auth.user.id, route: "/api/planning/chat" };

  try {
    const completion = await withinAiDeadline(deadline.signal, () => appAi.chat({
      messages: planningChatCompletionMessages(history, { finalize }),
      stream: false,
      max_tokens: MAX_TOKENS,
      reasoning_effort: "low",
      signal: deadline.signal,
    }));
    recordUsage({
      context: usageContext,
      provider: completion?.meta?.provider ?? "gemini",
      model: completion?.meta?.model ?? null,
      usage: completion?.usage,
      latencyMs: Date.now() - startedAt,
    });
    const text = completion?.choices?.[0]?.message?.content ?? "";
    if (!text.trim()) {
      return NextResponse.json(
        { ok: false, error: "AI 这次没给出回复，可以再发一次" },
        { status: 200 },
      );
    }
    const turn = parsePlanningChatReply(text);
    // 收口请求没定出目标时明确报错，让用户再点一次，避免回一句提问把人卡住
    if (finalize && !turn.ready) {
      return NextResponse.json(
        { ok: false, error: "这次没定出目标，可以再点一次，或者直接自己写" },
        { status: 200 },
      );
    }
    if (!turn.reply) {
      return NextResponse.json(
        { ok: false, error: "AI 这次没给出回复，可以再发一次" },
        { status: 200 },
      );
    }
    return NextResponse.json({ ok: true, ...turn });
  } catch (error) {
    const timedOut = error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError");
    recordUsage({
      context: usageContext,
      provider: "unknown",
      status: "error",
      errorCode: timedOut ? "timeout" : "provider_error",
      latencyMs: Date.now() - startedAt,
    });
    console.warn("[planning-chat] ai call failed", error instanceof Error ? error.message : error);
    return NextResponse.json(
      { ok: false, error: timedOut ? "AI 响应超时，可以先重试或手写目标" : "AI 暂时不可用，可以先重试或手写目标" },
      { status: 200 },
    );
  } finally {
    deadline.clear();
  }
}
