"use client";

import { useChinese } from "@/components/i18n/use-chinese";

/**
 * 今日路线 · 左栏（对照 `design-demos/time-chromatics/today.html` 的 `.intro`）
 *
 * 结构：衬线大标题（「色」字朱红）→ 导语 → 三格真实统计 → 今日认知色谱。
 * 统计全部来自 /api/user/stats 与今日时间桶，不写占位数字。
 */

import { T } from "@/lib/design-tokens";
import { cn } from "@/utils/utils";
import { AchievementPanel } from "./achievement-panel";
import { PlanSpectrum } from "./plan-spectrum";
import { StudyHeatmap } from "./study-heatmap";
import type { SubtaskWithTask } from "@/lib/api/tasks";
import type { TodayMetrics } from "./today-metrics";
import type { UserStats } from "./use-user-stats";

interface Props {
  stats: UserStats | null;
  metrics: TodayMetrics;
  rows?: SubtaskWithTask[];
  narrow: boolean;
}

export function TodayIntro({ stats, metrics, rows = [], narrow }: Props) {
  const zh = useChinese();
  return (
    <section
      className="flex flex-col border-b border-bd-card px-5 py-6 sm:px-6 lg:min-h-0 lg:overflow-y-auto lg:border-r lg:border-b-0 lg:px-8"
      style={{ background: T.bg }}
    >
      <div>
        <h1
          className={cn(
            "font-chromatic leading-[1.12] tracking-[-.03em] text-ink",
            narrow ? "text-display-sm" : "text-display"
          )}
        >
          今天的每一件，
          <br />
          都有它的<span className="text-error">色。</span>
        </h1>
        {!zh && (<p className="mt-4 max-w-[34ch] font-chromatic text-body leading-relaxed text-text-2">
          给每一种认知状态一种颜色。看见今天的节奏，也知道完成之后该往哪里去。
        </p>)}
      </div>

      {stats && <AchievementPanel stats={stats} metrics={metrics} />}

      <div className="mt-6 max-w-[260px]">
        <PlanSpectrum />
        <div className="mt-2 flex justify-between font-mono text-micro tracking-[.16em] text-text-3">
          <span>{zh ? "第一阶" : "L1"}</span>
          <span>{zh ? "第六阶" : "L6"}</span>
        </div>
      </div>

      <StudyHeatmap rows={rows} />
    </section>
  );
}
