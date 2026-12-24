"use client";

import { useEffect, useSyncExternalStore } from "react";
import { CheckCircle2, Play, Timer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Mono } from "@/components/ui/eyebrow";
import {
  getFocusSnapshot,
  getServerFocusSnapshot,
  hydrateFocusStore,
  startFocus,
  subscribeFocus,
} from "@/features/focus/store";
import type { SubtaskWithTask } from "@/lib/api/tasks";

interface TodayFocusBannerProps {
  rows: SubtaskWithTask[];
  todayHours: number;
}

/**
 * 今日执行进度与一键专注条（借鉴 Sunsama / TickTick 每日执行闭环）：
 * 展示今日完成进度条、已专注分钟数，并提供「专注下一项」快捷启动按钮。
 */
export function TodayFocusBanner({ rows, todayHours }: TodayFocusBannerProps) {
  const focus = useSyncExternalStore(subscribeFocus, getFocusSnapshot, getServerFocusSnapshot);

  useEffect(() => {
    hydrateFocusStore();
  }, []);

  if (rows.length === 0) return null;

  const doneCount = rows.filter((r) => r.completed).length;
  const totalCount = rows.length;
  const pct = Math.round((doneCount / totalCount) * 100);
  const nextPending = rows.find((r) => !r.completed) ?? null;
  const focusedMinutes = Math.floor(focus.completedTodaySec / 60);
  const isFocusingNext = Boolean(
    nextPending && focus.target?.subtaskId === nextPending.id && focus.running,
  );

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-field border border-bd-card bg-cream-light px-4 py-3">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2 text-body-sm">
          {nextPending ? (
            <Timer size={14} strokeWidth={2} className="shrink-0 text-error" aria-hidden="true" />
          ) : (
            <CheckCircle2 size={14} strokeWidth={2} className="shrink-0 text-success" aria-hidden="true" />
          )}
          <span className="font-bold text-ink">
            {nextPending ? `今日已完成 ${doneCount}/${totalCount} 项` : "今日计划已全部达成"}
          </span>
          <Mono className="text-caption text-text-3">
            已专注 {focusedMinutes} 分钟
            {todayHours > 0 ? ` / 预计 ${todayHours} 小时` : ""}
          </Mono>
        </div>

        <div
          role="progressbar"
          aria-label="今日完成进度"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
          className="mt-2 h-1.5 w-full overflow-hidden rounded-chip-sm bg-bd-card/70"
        >
          <div
            className="h-full rounded-chip-sm bg-ink transition-[width] duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {nextPending ? (
        <Button
          variant="app"
          size="xs"
          onClick={() =>
            startFocus({
              taskId: nextPending.taskId,
              subtaskId: nextPending.id,
              title: nextPending.title,
              bloomLevel: nextPending.bloomLevel,
            })
          }
          className="shrink-0"
        >
          <Play size={12} strokeWidth={2} aria-hidden="true" />
          {isFocusingNext ? "专注进行中" : "专注下一项"}
        </Button>
      ) : null}
    </div>
  );
}
