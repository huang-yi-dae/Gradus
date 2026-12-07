import { NextRequest, NextResponse } from "next/server";

import { appAi } from "@/lib/ai-client";
import {
  normalizePlanningChatMessages,
  parsePlanningChatReply,
  planningChatCompletionMessages,
} from "@/lib/ai/planning-chat";
import { requireAuth } from "@/lib/auth";
import { enforceRateLimit } from "@/lib/rate-limit";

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

  const body = (await request.json().catch(() => null)) as { messages?: unknown } | null;
  const history = normalizePlanningChatMessages(body?.messages);
  if (!history.length || history[history.length - 1].role !== "user") {
    return NextResponse.json(
      { ok: false, error: "请先说说你想学什么" },
      { status: 400 },
    );
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), AI_TIMEOUT_MS);

  try {
    const completion = await appAi.chat({
      messages: planningChatCompletionMessages(history),
      stream: false,
      max_tokens: MAX_TOKENS,
      signal: controller.signal,
    });
    const text = completion?.choices?.[0]?.message?.content ?? "";
    const turn = parsePlanningChatReply(text);
    if (!turn.reply) {
      return NextResponse.json(
        { ok: false, error: "AI 这次没给出回复，可以再发一次" },
        { status: 200 },
      );
    }
    return NextResponse.json({ ok: true, ...turn });
  } catch (error) {
    const aborted = error instanceof Error && error.name === "AbortError";
    console.warn("[planning-chat] ai call failed", error instanceof Error ? error.message : error);
    return NextResponse.json(
      { ok: false, error: aborted ? "AI 响应超时，可以先手写目标" : "AI 暂时不可用，可以先手写目标" },
      { status: 200 },
    );
  } finally {
    clearTimeout(timer);
  }
}
