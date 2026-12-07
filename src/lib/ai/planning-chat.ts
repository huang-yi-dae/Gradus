import { PLANNING_CHAT_PROMPT } from "./prompts";

/**
 * 新建任务对话（PlanChat）的纯函数层。
 *
 * 这些函数不碰网络、不碰数据库，路由与组件都只调用它们，单测直接打这里。
 */

export type PlanningChatRole = "user" | "assistant";

export interface PlanningChatMessage {
  role: PlanningChatRole;
  content: string;
}

export interface PlanningChatTurn {
  /** 展示给用户的一句话（通常是一个问题） */
  reply: string;
  /** 收敛出来的目标；ready 为 false 时是空串 */
  goal: string;
  /** 信息是否已经足够开始规划 */
  ready: boolean;
}

/**
 * 最多带上最近多少条消息（一问一答算两条）。
 *
 * 这是上下文预算，不限制用户能聊多少轮：聊得再长也能继续，
 * 只是更早的消息会被丢掉，所以目标相关信息越早说越稳。
 */
export const PLANNING_CHAT_MAX_MESSAGES = 30;

/** 单条消息截断长度 */
export const PLANNING_CHAT_MAX_MESSAGE_CHARS = 600;

/** 全部历史消息的字符预算，超出后从最早的消息开始丢 */
export const PLANNING_CHAT_MAX_TOTAL_CHARS = 6000;

/** 建议目标的最大长度：太长就不是「一句话目标」了，直接截断 */
const GOAL_MAX_CHARS = 120;

/** 模型没按 JSON 回复时，reply 最多展示这么多字 */
const FALLBACK_REPLY_MAX_CHARS = 300;

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

/**
 * 把客户端传来的 messages 洗成可信的历史。
 *
 * 只保留 user / assistant、只保留文本、超过预算的部分从头截掉，
 * 这样即使请求体被构造得很大，也不会把提示词挤爆。
 */
export function normalizePlanningChatMessages(input: unknown): PlanningChatMessage[] {
  if (!Array.isArray(input)) return [];

  const kept: PlanningChatMessage[] = [];
  const recent = input.slice(-PLANNING_CHAT_MAX_MESSAGES);
  let budget = PLANNING_CHAT_MAX_TOTAL_CHARS;

  for (const raw of recent) {
    const record = asRecord(raw);
    if (!record) continue;
    const role = record.role;
    const content = record.content;
    if (role !== "user" && role !== "assistant") continue;
    if (typeof content !== "string") continue;

    const text = content.trim().slice(0, PLANNING_CHAT_MAX_MESSAGE_CHARS);
    if (!text || budget <= 0) continue;
    const clipped = text.slice(0, budget);
    budget -= clipped.length;
    kept.push({ role, content: clipped });
  }

  return kept;
}

/** 组装成 OpenAI 兼容的 messages：一条 system 加全部历史 */
export function planningChatCompletionMessages(history: PlanningChatMessage[]) {
  return [{ role: "system", content: PLANNING_CHAT_PROMPT }, ...history];
}

/**
 * 解析模型的 JSON 回复。
 *
 * 模型偶尔会带 ```json 围栏、前后来一句客套话，或者干脆只回一句人话，
 * 这里都要能兜住：拿不到 JSON 就把原文当 reply，ready 保持 false。
 */
export function parsePlanningChatReply(raw: unknown): PlanningChatTurn {
  const text = typeof raw === "string" ? raw.trim() : "";
  if (!text) return { reply: "", goal: "", ready: false };

  let cleaned = text;
  if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  }

  const match = cleaned.match(/\{[\s\S]*\}/);
  const parsed = match ? safeParse(match[0]) : null;
  if (!parsed) {
    return { reply: text.slice(0, FALLBACK_REPLY_MAX_CHARS), goal: "", ready: false };
  }

  const reply = typeof parsed.reply === "string" ? parsed.reply.trim() : "";
  const goal = typeof parsed.goal === "string" ? parsed.goal.trim().slice(0, GOAL_MAX_CHARS) : "";
  const ready = parsed.ready === true && goal.length > 0;

  return {
    reply: reply || (ready ? "信息够了，我按这个目标来安排。" : ""),
    goal: ready ? goal : "",
    ready,
  };
}

function safeParse(candidate: string): Record<string, unknown> | null {
  try {
    // 模型常在最后一个字段后多写一个逗号，先清掉再解析
    return asRecord(JSON.parse(candidate.replace(/,\s*([}\]])/g, "$1")));
  } catch {
    return null;
  }
}
