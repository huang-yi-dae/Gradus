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
 * 一次对话请求的上下文预算（2 万字）。
 *
 * 历史消息和系统提示词共用这块空间：提示词先占一份，剩下的留给对话。
 * 这只是预算，不限制轮数，聊多久都行，装不下的旧消息会被丢掉。
 */
export const PLANNING_CHAT_CONTEXT_CHARS = 20_000;

/** 系统提示词预留的字符额度：PLANNING_CHAT_PROMPT 本身也要占地方 */
export const PLANNING_CHAT_SYSTEM_RESERVE_CHARS = 1_000;

/** 历史消息可用的字符预算 */
export const PLANNING_CHAT_MAX_TOTAL_CHARS =
  PLANNING_CHAT_CONTEXT_CHARS - PLANNING_CHAT_SYSTEM_RESERVE_CHARS;

/** 单条消息截断长度 */
export const PLANNING_CHAT_MAX_MESSAGE_CHARS = 600;

/**
 * 用户点「聊完了，帮我定目标」时补上的一轮用户话。
 *
 * 放在 user 位而不是再加一条 system，是为了兼容只允许 system 排第一的模型。
 */
export const PLANNING_CHAT_FINALIZE_TURN =
  "我这边聊完了，别再问我问题，直接根据上面所有对话定最终目标。";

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
 * 只保留 user / assistant、只保留文本；从最新一条往回装，装到预算用完为止，
 * 所以丢掉的是更早的消息，最近说的内容一定在。
 */
export function normalizePlanningChatMessages(input: unknown): PlanningChatMessage[] {
  if (!Array.isArray(input)) return [];

  const kept: PlanningChatMessage[] = [];
  let budget = PLANNING_CHAT_MAX_TOTAL_CHARS;

  for (let index = input.length - 1; index >= 0 && budget > 0; index -= 1) {
    const record = asRecord(input[index]);
    if (!record) continue;
    const role = record.role;
    const content = record.content;
    if (role !== "user" && role !== "assistant") continue;
    if (typeof content !== "string") continue;

    const text = content.trim().slice(0, PLANNING_CHAT_MAX_MESSAGE_CHARS);
    if (!text) continue;
    const clipped = text.slice(0, budget);
    budget -= clipped.length;
    kept.push({ role, content: clipped });
  }

  return kept.reverse();
}

/**
 * 组装成 OpenAI 兼容的 messages：一条 system 加全部历史。
 *
 * finalize 为真时在末尾补一句「聊完了，直接定目标」，让模型做收口而不是继续追问。
 */
export function planningChatCompletionMessages(
  history: PlanningChatMessage[],
  options: { finalize?: boolean } = {},
) {
  const messages: { role: string; content: string }[] = [
    { role: "system", content: PLANNING_CHAT_PROMPT },
    ...history,
  ];
  if (options.finalize) messages.push({ role: "user", content: PLANNING_CHAT_FINALIZE_TURN });
  return messages;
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
