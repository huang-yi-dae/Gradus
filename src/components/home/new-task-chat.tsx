"use client";

/**
 * 新建任务里的「和 AI 聊聊」。
 *
 * 场景：用户只有一个模糊念头（「想学点编程」），直接提交只会得到一份猜出来的计划。
 * 这里用几轮对话把「到什么程度 / 什么基础 / 有多少时间」问清楚，收敛成一条目标，
 * 再交回新建任务输入框由用户确认。
 *
 * 边界：不写库、不建任务、不扣规划次数；AI 不可用时只提示，用户随时可以退回手写。
 */

import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowUp, Check, Loader2, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { cn } from "@/utils/utils";
import { scrollChatToBottom } from "./chat-scroll";

type BubbleRole = "user" | "assistant" | "error";

interface Bubble {
  id: number;
  role: BubbleRole;
  content: string;
}

interface Props {
  /** 收敛出目标后回填给新建任务输入框 */
  onUseGoal: (goal: string) => void;
}

export function NewTaskChat({ onUseGoal }: Props) {
  const { t } = useTranslation(undefined, { lng: "zh-CN" });
  const [bubbles, setBubbles] = useState<Bubble[]>(() => [
    { id: 0, role: "assistant", content: t("newTask.chat.intro") },
  ]);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(false);
  const [finalizing, setFinalizing] = useState(false);
  const [suggestion, setSuggestion] = useState("");
  const seq = useRef(1);
  const pendingRef = useRef(false);
  const requestRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const hasUserTurn = bubbles.some((bubble) => bubble.role === "user");

  useEffect(() => () => requestRef.current?.abort(), []);

  // 新消息、加载提示和错误气泡出现时都滚到底部，避免用户看不到最新回复。
  useEffect(() => {
    scrollChatToBottom(scrollRef.current);
  }, [bubbles, pending, finalizing]);

  const send = async (finalize = false) => {
    const text = draft.trim();
    if (pendingRef.current) return;
    if (!finalize && !text) return;

    const history: Bubble[] = [
      ...bubbles.filter((bubble) => bubble.role !== "error"),
      ...(finalize ? [] : [{ id: seq.current++, role: "user" as const, content: text }]),
    ];
    setBubbles(history);
    setDraft("");
    pendingRef.current = true;
    setPending(true);
    setFinalizing(finalize);
    setSuggestion("");
    const controller = new AbortController();
    requestRef.current = controller;
    // 服务端 30 秒硬超时；前端再留 5 秒余量，避免平台超时时只剩一个空白气泡。
    const timeout = window.setTimeout(() => controller.abort(), 35_000);

    try {
      const response = await fetch("/api/planning/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          messages: history.map(({ role, content }) => ({ role, content })),
          finalize,
        }),
      });
      const data = (await response.json().catch(() => null)) as
        | { ok?: boolean; reply?: string; goal?: string; ready?: boolean; error?: string }
        | null;

      if (!response.ok || !data?.ok) {
        if (!finalize) setDraft(text);
        setBubbles((prev) => [
          ...(finalize ? prev : prev.slice(0, -1)),
          { id: seq.current++, role: "error", content: data?.error || t("newTask.chat.failed") },
        ]);
        return;
      }

      setBubbles((prev) => [
        ...prev,
        { id: seq.current++, role: "assistant", content: data.reply ?? "" },
      ]);
      if (data.ready && data.goal) setSuggestion(data.goal);
    } catch (error) {
      if (!finalize) setDraft(text);
      const timedOut = error instanceof Error && error.name === "AbortError";
      setBubbles((prev) => [
        ...(finalize ? prev : prev.slice(0, -1)),
        { id: seq.current++, role: "error", content: t(timedOut ? "newTask.chat.timeout" : "newTask.chat.network") },
      ]);
    } finally {
      window.clearTimeout(timeout);
      requestRef.current = null;
      pendingRef.current = false;
      setPending(false);
      setFinalizing(false);
    }
  };

  return (
    <div className="flex flex-col gap-2.5">
      <div ref={scrollRef} className="flex max-h-[230px] min-h-[150px] flex-col gap-2 overflow-y-auto pr-0.5 [scrollbar-width:thin]">
        {bubbles.map((bubble) => (
          <p
            key={bubble.id}
            className={cn(
              "max-w-[86%] rounded-field px-3 py-2 text-caption leading-[19px] whitespace-pre-wrap",
              bubble.role === "user"
                ? "self-end bg-ink text-cream"
                : bubble.role === "error"
                  ? "self-start bg-error-soft text-error"
                  : "self-start border border-bd-card bg-card text-ink"
            )}
          >
            {bubble.content}
          </p>
        ))}
        {pending && (
          <p className="inline-flex items-center gap-1.5 self-start rounded-field border border-bd-card bg-card px-3 py-2 text-caption text-text-2">
            <Loader2 size={12} className="animate-spin" />
            {t(finalizing ? "newTask.chat.finalizing" : "newTask.chat.thinking")}
          </p>
        )}
      </div>

      {/* 聊够了就让 AI 自己从整段对话里定目标，不必再等它追问 */}
      {hasUserTurn && !suggestion && (
        <button
          type="button"
          disabled={pending}
          onClick={() => void send(true)}
          className="flex w-fit cursor-pointer items-center gap-1 bg-transparent py-0.5 text-left text-caption font-semibold text-text-2 transition-colors hover:text-error disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Check size={12} />
          {t("newTask.chat.finalize")}
        </button>
      )}

      {suggestion && (
        <div className="rounded-field border border-error/40 bg-error-soft px-3 py-2">
          <p className="text-2xs font-semibold tracking-wide text-text-2 uppercase">
            {t("newTask.chat.suggested")}
          </p>
          <p className="mt-1 text-caption leading-[19px] text-ink">{suggestion}</p>
          <Button
            variant="app"
            size="sm"
            className="mt-2"
            onClick={() => onUseGoal(suggestion)}
          >
            <Sparkles size={13} />
            {t("newTask.chat.useGoal")}
          </Button>
        </div>
      )}

      <div className="flex items-end gap-2">
        <Textarea
          value={draft}
          rows={2}
          maxLength={600}
          placeholder={t("newTask.chat.placeholder")}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              void send();
            }
          }}
          className="min-h-[52px] tracking-[-.01em] focus:border-error focus:shadow-none focus:ring-2 focus:ring-error/30"
        />
        <Button
          variant="app"
          size="icon"
          aria-label={t("newTask.chat.send")}
          disabled={!draft.trim() || pending}
          onClick={() => void send()}
        >
          <ArrowUp size={15} />
        </Button>
      </div>

      <p className="text-micro text-text-3">{t("newTask.chat.hint")}</p>
    </div>
  );
}
