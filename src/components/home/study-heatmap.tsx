"use client";

import { useEffect, useMemo, useState } from "react";
import { Mono } from "@/components/ui/eyebrow";
import { BLOOM_CHROMATIC } from "@/lib/design-tokens";
import { buildStudyHeatmap } from "@/features/stats/heatmap";
import type { SubtaskWithTask } from "@/lib/api/tasks";

interface StudyHeatmapProps {
  rows: SubtaskWithTask[];
}

const LEVEL_COLORS: Record<1 | 2 | 3, string> = {
  1: BLOOM_CHROMATIC[1],
  2: BLOOM_CHROMATIC[3],
  3: BLOOM_CHROMATIC[4],
};

/**
 * 近 5 周（35 天）学习热力图：
 * 以时间色谱三阶（青苔绿 / 赭 / 朱砂）呈现每日打卡强度，客户端挂载后计算避免 SSR 水合偏差。
 */
export function StudyHeatmap({ rows }: StudyHeatmapProps) {
  const [clientNow, setClientNow] = useState<number | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 客户端挂载后取本地时间戳，避免 SSR 水合不一致
    setClientNow(Date.now());
  }, []);

  const cells = useMemo(() => {
    if (clientNow === null) return [];
    const completedDates = rows.filter((r) => r.completed).map((r) => r.completedAt);
    return buildStudyHeatmap(completedDates, 35, clientNow);
  }, [rows, clientNow]);

  if (rows.length === 0 || cells.length === 0) return null;

  const activeDays = cells.filter((c) => c.count > 0).length;

  return (
    <div className="mt-6 max-w-[260px]" aria-label="近 35 天学习热力图">
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <span className="text-caption font-bold text-text-2">近 5 周活跃</span>
        <Mono className="text-2xs text-text-3">{activeDays} 天有打卡</Mono>
      </div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((cell) => (
          <span
            key={cell.dateKey}
            title={`${cell.dateKey} · 完成 ${cell.count} 项`}
            className={
              cell.isToday
                ? "block h-3.5 w-full rounded-chip-sm ring-1 ring-ink/50"
                : "block h-3.5 w-full rounded-chip-sm"
            }
            style={{
              background: cell.level === 0 ? "var(--bd-card)" : LEVEL_COLORS[cell.level],
              opacity: cell.level === 0 ? 0.55 : 1,
            }}
          />
        ))}
      </div>
      <div className="mt-2 flex items-center justify-end gap-1 font-mono text-2xs text-text-3" aria-hidden="true">
        <span>少</span>
        <span className="size-2.5 rounded-chip-sm bg-bd-card opacity-55" />
        <span className="size-2.5 rounded-chip-sm" style={{ background: LEVEL_COLORS[1] }} />
        <span className="size-2.5 rounded-chip-sm" style={{ background: LEVEL_COLORS[2] }} />
        <span className="size-2.5 rounded-chip-sm" style={{ background: LEVEL_COLORS[3] }} />
        <span>多</span>
      </div>
    </div>
  );
}
