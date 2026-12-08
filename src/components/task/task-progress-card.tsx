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
 * 屏二总体进度卡（§3 屏幕二）：左为标签与真实计数，中为点缀黄进度条，
 * 右为 26px 百分比。桌面端三列栅格 minmax(0,230px) / 1fr / auto；
 * 窄屏改为纵向堆叠，避免计数、进度条与百分比互相挤压。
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
    <Card className="gap-0">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,230px)_minmax(0,1fr)_auto] sm:items-center sm:gap-5">
        <div className="min-w-0">
          <h3 className="font-chromatic text-body-lg font-bold">总体进度</h3>
          <Mono className="mt-1 block text-micro text-text-3">
            {detail.join(" · ")}
            {total > 0 ? ` · 共 ${total} 个子任务` : ""}
          </Mono>
        </div>
        <ProgressBar percent={completedCount > 0 ? pct : 0} label="总体完成度" className="min-w-0" />
        <b className="justify-self-end font-chromatic text-[26px] leading-none font-black sm:justify-self-auto">{pct}%</b>
      </div>
    </Card>
  );
}
