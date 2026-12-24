"use client";

import { useChinese } from "@/components/i18n/use-chinese";

import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import type { Subtask } from "@/lib/db/schema";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardHeader, CardTitle } from "@/components/ui/card";
import { Mono } from "@/components/ui/eyebrow";
import { BLOOM_CONFIG, bloomChromaticText } from "@/lib/design-tokens";
import { Tag } from "@/components/ui/badge";
import { bloomOf } from "@/components/home/subtask-line-model";
import { cn } from "@/utils/utils";
import { GanttBar } from "./gantt-bar";
import { GanttKey } from "./gantt-key";
import { barPlacement, GANTT_COLS, planGanttWindow } from "./gantt-window";
import { buildSubtaskViews } from "./subtask-view-model";
import { todayOffsetOf } from "./task-dates";

interface GanttChartProps {
  subtasks: Subtask[];
  totalDays: number;
  animated?: boolean;
  /** 为 true 时在卡头提供收起/展开开关（屏二默认为 false，直接展示） */
  collapsible?: boolean;
  defaultOpen?: boolean;
  /** 任务起始日，决定表头星期与日期；缺失时退化为 D1/D2 相对天数 */
  startDate?: string | Date | null;
  /** 可选：当前选中的子任务 ID 与选中回调（点击甘特行同步右侧详情） */
  selectedId?: string | null;
  onSelect?: (id: string) => void;
}

const TRACK = "grid grid-cols-[repeat(8,minmax(0,1fr))] gap-1.5";
const BLOOM_LEVELS = [1, 2, 3, 4, 5, 6] as const;

/**
 * 屏二甘特图（时间色谱）：8 列网格，条形以 `--s`（起始列）/ `--c`（跨列数）落位。
 * **色条颜色 = 认知层级**，与接续排期视图同一套语义；完成与否靠条内的 ✓ 区分。
 */
export function GanttChart({
  subtasks,
  totalDays,
  animated = true,
  collapsible = false,
  defaultOpen = true,
  startDate,
  selectedId,
  onSelect,
}: GanttChartProps) {
  const zh = useChinese();
  const [open, setOpen] = useState(defaultOpen);
  if (subtasks.length === 0) return null;

  const todayOffset = todayOffsetOf(startDate);
  const views = buildSubtaskViews(subtasks, startDate, todayOffset);
  const win = planGanttWindow(views, totalDays, startDate, todayOffset);
  const hidden = win.hiddenBefore + win.hiddenAfter;
  const first = win.cols[0];
  const last = win.cols[GANTT_COLS - 1];

  const footParts = [
    `${first.date} – ${last.date}`,
    todayOffset === null ? "未设置起始日期" : win.cols.some((c) => c.isToday) ? "朱砂底列为今天" : "今天在本窗口之外",
  ];
  if (hidden > 0) footParts.push(`另有 ${hidden} 个子任务在本窗口之外`);

  return (
    <Card size="sm" className="gap-0 p-5">
      <CardHeader className="mb-3 max-sm:flex-col max-sm:items-start max-sm:gap-2">
        <CardTitle className="font-chromatic">时间排期甘特图</CardTitle>
        <CardAction className="min-w-0 max-sm:w-full">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            {BLOOM_LEVELS.map((level) => (
              <span
                key={level}
                className="inline-flex items-center gap-1.5 whitespace-nowrap font-mono text-micro font-medium tracking-[.05em] text-text-2"
              >
                <GanttKey level={level} />
                {zh ? `第 ${level} 阶` : `L${level}`} {BLOOM_CONFIG[level].name}
              </span>
            ))}
            {collapsible && (
              <Button
                variant="outline"
                size="xs"
                className="ml-2"
                aria-expanded={open}
                onClick={() => setOpen((v) => !v)}
              >
                {open ? <ChevronUp size={14} strokeWidth={2} /> : <ChevronDown size={14} strokeWidth={2} />}
                {open ? "收起" : "展开"}
              </Button>
            )}
          </div>
        </CardAction>
      </CardHeader>

      {open && (
        <div className="relative mt-1 [--g-lab:198px]">
          <div className="mb-2 grid grid-cols-[var(--g-lab)_minmax(0,1fr)] items-center gap-1.5 max-sm:mb-1 max-sm:grid-cols-1 max-sm:gap-1">
            <Mono className="flex min-w-0 items-center gap-2 text-text-3">子任务</Mono>
            <div className={TRACK}>
              {win.cols.map((c) => (
                <span
                  key={c.key}
                  title={c.date}
                  className={cn(
                    "rounded-tag px-1.5 py-1 text-center font-mono text-micro font-medium tracking-[.05em] text-text-3",
                    c.isToday && "bg-error-soft font-bold text-error",
                  )}
                >
                  {zh ? c.label.replace(/^D(\d+)$/, "第 $1 天") : c.label}
                </span>
              ))}
            </div>
          </div>

          <div className="relative">
            <div
              aria-hidden
              className={cn(TRACK, "pointer-events-none absolute inset-y-0 right-0 left-[calc(var(--g-lab)+6px)] max-sm:hidden")}
            >
              {win.cols.map((c) => (
                <span key={c.key} className={c.isToday ? "rounded-chip-sm bg-error-soft" : "rounded-chip-sm"} />
              ))}
            </div>

            {views.map((v, i) => {
              const place = barPlacement(v, win);
              const { level, known, config } = bloomOf(v);
              const title = `${v.subtask.title} · ${v.schedule} · ${v.durationDays} 天${known ? "" : " · 层级未标注"}`;
              const selected = selectedId === v.subtask.id;
              return (
                <div
                  key={v.subtask.id}
                  onClick={onSelect ? () => onSelect(v.subtask.id) : undefined}
                  className={cn(
                    "grid h-8 grid-cols-[var(--g-lab)_minmax(0,1fr)] items-center gap-1.5 rounded-tag px-1 -mx-1 transition-colors max-sm:h-auto max-sm:grid-cols-1 max-sm:gap-1 max-sm:pb-3",
                    onSelect && "cursor-pointer hover:bg-cream-light/80",
                    selected && "bg-cream-light",
                  )}
                >
                  <span className="flex min-w-0 items-center gap-2" title={title}>
                    <b className="truncate text-body-sm font-medium text-ink">{v.subtask.title}</b>
                    {known ? (
                      <em
                        className="shrink-0 font-mono text-2xs font-bold not-italic"
                        style={{ color: bloomChromaticText(level) }}
                      >
                        L{level} {config.name}
                      </em>
                    ) : (
                      <Tag>层级未标注</Tag>
                    )}
                  </span>
                  <div className={TRACK}>
                    {place && (
                      <GanttBar
                        level={known ? level : null}
                        done={v.state === "done"}
                        col={place.col}
                        count={place.count}
                        title={title}
                        animated={animated}
                        delaySec={i * 0.08}
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <Mono className="mt-4 block text-caption text-text-3">{footParts.join(" · ")}</Mono>
        </div>
      )}
    </Card>
  );
}
