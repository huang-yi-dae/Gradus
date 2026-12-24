"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Check, ChevronDown, ChevronUp, Pause, Play, RotateCcw, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { Mono } from "@/components/ui/eyebrow";
import { bloomChromatic } from "@/lib/design-tokens";
import { isDemoTaskId } from "@/features/demo/demo-task";
import { toggleSubtaskMutation } from "@/features/tasks/mutations";
import {
  extendFocus,
  getFocusSnapshot,
  getServerFocusSnapshot,
  hydrateFocusStore,
  resetFocus,
  setFocusPreset,
  stopFocus,
  subscribeFocus,
  tickFocus,
  toggleFocusRunning,
} from "@/features/focus/store";
import { offerTimeFeedback } from "@/components/home/time-feedback-toast";

const PRESETS = [15, 25, 45] as const;

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function playGentleBell(): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.9);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.95);
  } catch {
    // ignore browser autoplay restriction
  }
}

/**
 * 全局悬浮专注计时条（暖纸书卷 + 深色带语言，与 Toaster 同体系）。
 * 支持展开态（完整控制 + 15/25/45m 预设）与迷你胶囊态（避免遮挡底部色带或移动端悬浮入口）。
 */
export function FocusTimerBar() {
  const pathname = usePathname();
  const inWorkspace = Boolean(pathname && (pathname.startsWith("/app") || pathname.startsWith("/task/")));
  const snap = useSyncExternalStore(subscribeFocus, getFocusSnapshot, getServerFocusSnapshot);
  const [minimized, setMinimized] = useState(false);

  useEffect(() => {
    hydrateFocusStore();
  }, []);

  useEffect(() => {
    if (!snap.running) return;
    const timer = window.setInterval(() => {
      const { finished } = tickFocus();
      if (finished) {
        playGentleBell();
        toast.success(`专注完成：${getFocusSnapshot().target?.title ?? "当前任务"}`);
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [snap.running]);

  useEffect(() => {
    if (!inWorkspace || !snap.target || !snap.running) return;
    const prev = document.title;
    document.title = `${formatClock(snap.remainingSec)} · ${snap.target.title} | Gradus`;
    return () => {
      document.title = prev;
    };
  }, [inWorkspace, snap.target, snap.running, snap.remainingSec]);

  if (!inWorkspace || !snap.target) return null;

  const target = snap.target;
  const activeMinutes = Math.round(snap.durationSec / 60);
  const progressPct = snap.durationSec > 0
    ? Math.round(((snap.durationSec - snap.remainingSec) / snap.durationSec) * 100)
    : 0;
  const dotColor = bloomChromatic(target.bloomLevel ?? 3);

  const handleFinishSubtask = async () => {
    const outcome = await toggleSubtaskMutation({
      taskId: target.taskId,
      subtaskId: target.subtaskId,
      current: false,
      notify: (msg) => toast(msg),
      messages: {
        markDoneFailed: "标记完成失败，请重试",
        markUndoneFailed: "取消完成失败，请重试",
        taskStatusFailed: "任务状态更新失败，请重试",
      },
    });
    if (outcome.ok) {
      stopFocus();
      toast.success(`已完成「${target.title}」`);
      offerTimeFeedback(target.subtaskId);
    }
  };

  if (minimized) {
    return (
      <aside
        aria-label="专注计时器（已折叠）"
        className="fixed bottom-16 left-3 z-50 flex items-center gap-2 rounded-pill border border-bd-dark bg-band-dark px-3 py-1.5 text-on-dark shadow-lg md:bottom-5 md:left-5"
      >
        <span className="size-2 shrink-0 rounded-full" style={{ background: dotColor }} aria-hidden="true" />
        <Mono className="text-body font-bold text-on-dark tabular-nums">{formatClock(snap.remainingSec)}</Mono>
        <IconButton
          onClick={() => toggleFocusRunning()}
          aria-label={snap.running ? "暂停专注" : "继续专注"}
          className="size-7 rounded-pill border-bd-dark bg-transparent text-accent hover:border-accent"
        >
          {snap.running ? <Pause size={12} strokeWidth={2} /> : <Play size={12} strokeWidth={2} />}
        </IconButton>
        <IconButton
          onClick={() => setMinimized(false)}
          aria-label="展开专注计时器"
          title="展开专注计时器"
          className="size-7 rounded-pill border-bd-dark bg-transparent text-on-dark-2 hover:text-on-dark"
        >
          <ChevronUp size={14} strokeWidth={2} />
        </IconButton>
      </aside>
    );
  }

  return (
    <aside
      aria-label="专注计时器"
      className="fixed bottom-16 left-1/2 z-50 w-[min(640px,calc(100vw-24px))] -translate-x-1/2 overflow-hidden rounded-popover border border-bd-dark bg-band-dark text-on-dark shadow-lg md:bottom-5"
    >
      <div className="h-1 w-full bg-bd-dark" aria-hidden="true">
        <div
          className="h-full bg-accent transition-[width] duration-300"
          style={{ width: `${Math.min(100, Math.max(0, progressPct))}%` }}
        />
      </div>

      <div className="flex flex-col gap-2.5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
        {/* 第一行（窄屏）/ 左侧（宽屏）：任务名 + 倒计时 */}
        <div className="flex min-w-0 flex-1 items-center justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <span
              className="size-2.5 shrink-0 rounded-full"
              style={{ background: dotColor }}
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1">
              {isDemoTaskId(target.taskId) ? (
                <p className="truncate text-body font-bold text-on-dark">{target.title}</p>
              ) : (
                <Link
                  href={`/task/${target.taskId}`}
                  title="查看该任务完整详情"
                  className="block truncate text-body font-bold text-on-dark transition-colors hover:text-accent"
                >
                  {target.title}
                </Link>
              )}
              <div className="mt-0.5 hidden items-center gap-1.5 sm:flex">
                {PRESETS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setFocusPreset(m)}
                    className={
                      activeMinutes === m
                        ? "rounded-chip-sm bg-accent/20 px-1.5 py-0.5 font-mono text-2xs font-bold text-accent"
                        : "rounded-chip-sm px-1.5 py-0.5 font-mono text-2xs text-on-dark-3 transition-colors hover:text-on-dark"
                    }
                  >
                    {m}m
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => extendFocus(5)}
                  title="延长 5 分钟专注"
                  className="rounded-chip-sm border border-bd-dark px-1.5 py-0.5 font-mono text-2xs text-on-dark-2 transition-colors hover:border-accent hover:text-accent"
                >
                  +5m
                </button>
              </div>
            </div>
          </div>

          <Mono className="shrink-0 text-title font-black tracking-tight text-on-dark tabular-nums">
            {formatClock(snap.remainingSec)}
          </Mono>
        </div>

        {/* 第二行（窄屏）/ 右侧（宽屏）：预设（窄屏）+ 控制按钮 */}
        <div className="flex items-center justify-between gap-2 sm:justify-end">
          <div className="flex items-center gap-1 sm:hidden">
            {PRESETS.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setFocusPreset(m)}
                className={
                  activeMinutes === m
                    ? "rounded-chip-sm bg-accent/20 px-1.5 py-0.5 font-mono text-2xs font-bold text-accent"
                    : "rounded-chip-sm px-1.5 py-0.5 font-mono text-2xs text-on-dark-3"
                }
              >
                {m}m
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5">
            <Button
              variant="accent"
              size="xs"
              className="px-2.5 sm:px-3"
              onClick={() => toggleFocusRunning()}
              aria-label={snap.running ? "暂停专注" : "继续专注"}
            >
              {snap.running ? <Pause size={14} strokeWidth={2} /> : <Play size={14} strokeWidth={2} />}
              {snap.running ? "暂停" : "继续"}
            </Button>
            <IconButton
              onClick={() => resetFocus()}
              aria-label="重置计时"
              title="重置计时"
              className="size-7 rounded-icon border-bd-dark bg-transparent text-on-dark-2 hover:border-on-dark-3 hover:text-on-dark sm:size-8"
            >
              <RotateCcw size={14} strokeWidth={2} />
            </IconButton>
            <Button
              variant="onDark"
              size="xs"
              className="px-2.5 sm:px-3"
              onClick={handleFinishSubtask}
              title="完成此子任务并结束专注"
            >
              <Check size={14} strokeWidth={2} />
              完成
            </Button>
            <IconButton
              onClick={() => setMinimized(true)}
              aria-label="收起为迷你胶囊"
              title="收起为迷你胶囊"
              className="size-7 rounded-icon border-bd-dark bg-transparent text-on-dark-3 hover:border-on-dark-3 hover:text-on-dark sm:size-8"
            >
              <ChevronDown size={14} strokeWidth={2} />
            </IconButton>
            <IconButton
              onClick={() => stopFocus()}
              aria-label="关闭专注计时器"
              title="关闭专注计时器"
              className="size-7 rounded-icon border-bd-dark bg-transparent text-on-dark-3 hover:border-on-dark-3 hover:text-on-dark sm:size-8"
            >
              <X size={14} strokeWidth={2} />
            </IconButton>
          </div>
        </div>
      </div>
    </aside>
  );
}
