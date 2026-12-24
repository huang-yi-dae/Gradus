"use client";

import { Card } from "@/components/ui/card";
import { Mono } from "@/components/ui/eyebrow";
import { ProgressBar } from "./progress-bar";
import type { SubtaskState } from "./subtask-view-model";

interface TaskProgressCardProps {
  completedCount: number;
  states: Record<SubtaskState, number>;
  total: number;
  /** 0–100 */
  pct: number;
  remainingDays: number;
}

/**
 * 屏二总体进度卡（暖纸书卷 + 时间色谱）：
 * 四格关键指标（总体进度 / 已完成 / 进行中 / 剩余天数）+ 底部进度条，
 * 层次清晰，窄屏自动折为 2×2 网格。
 */
export function TaskProgressCard({
  completedCount,
  states,
  total,
  pct,
  remainingDays,
}: TaskProgressCardProps) {
  const detail = [
    `${states.done} 已完成`,
    `${states.live} 进行中`,
    `${states.plan} 计划中`,
  ];
  if (remainingDays > 0) detail.push(`剩余 ${remainingDays} 天`);

  return (
    <Card size="sm" className="gap-4 p-5">
      <div className="grid grid-cols-2 gap-4 border-b border-bd-card pb-4 sm:grid-cols-4">
        <div className="min-w-0">
          <span className="block text-caption text-text-3">总体进度</span>
          <strong className="mt-1 block font-chromatic text-title-lg leading-none font-black text-ink">
            {pct}%
          </strong>
        </div>
        <div className="min-w-0">
          <span className="block text-caption text-text-3">已完成</span>
          <strong className="mt-1 block font-chromatic text-title-lg leading-none font-bold text-ink">
            {states.done}
            <span className="ml-1 font-mono text-body-sm font-normal text-text-3">/ {total}</span>
          </strong>
        </div>
        <div className="min-w-0">
          <span className="block text-caption text-text-3">进行中</span>
          <strong className="mt-1 block font-chromatic text-title-lg leading-none font-bold text-ink">
            {states.live}
          </strong>
        </div>
        <div className="min-w-0">
          <span className="block text-caption text-text-3">剩余天数</span>
          <strong className="mt-1 block font-chromatic text-title-lg leading-none font-bold text-ink">
            {remainingDays > 0 ? `${remainingDays} 天` : "—"}
          </strong>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <ProgressBar percent={completedCount > 0 ? pct : 0} label="总体完成度" className="min-w-0" />
        <Mono className="block text-caption text-text-3">
          {detail.join(" · ")}
          {total > 0 ? ` · 共 ${total} 个子任务` : ""}
        </Mono>
      </div>
    </Card>
  );
}
