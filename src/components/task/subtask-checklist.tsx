"use client";

import { Check } from "lucide-react";
import { useChinese } from "@/components/i18n/use-chinese";
import { Card, CardAction, CardHeader, CardTitle } from "@/components/ui/card";
import { ChromaticTag } from "@/components/ui/chromatic-tag";
import { Mono } from "@/components/ui/eyebrow";
import { bloomChromatic } from "@/lib/design-tokens";
import { deepHoursOf } from "@/lib/workload";
import { cn } from "@/utils/utils";
import { SubtaskMark } from "./subtask-mark";
import type { SubtaskState, SubtaskView } from "./subtask-view-model";

interface SubtaskChecklistProps {
  views: SubtaskView[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  /** 第二参数为该子任务当前的 completed 值，由页面层取反后乐观提交 */
  onToggle: (id: string, current: boolean) => void;
  readOnly?: boolean;
}

const STATE_LABEL: Record<SubtaskState, string> = {
  done: "已完成",
  live: "进行中",
  plan: "计划中",
};

/**
 * 屏二子任务清单（时间色谱）：认知色轨 + 彩色层级标签 + 每日工时。
 * 选中态以暖纸浅底 + 墨边高亮，不再在色轨上叠加黄色内阴影。
 */
export function SubtaskChecklist({
  views,
  selectedId,
  onSelect,
  onToggle,
  readOnly = false,
}: SubtaskChecklistProps) {
  const zh = useChinese();
  return (
    <Card size="sm" className="gap-0 p-5">
      <CardHeader className="mb-3">
        <CardTitle className="font-chromatic">子任务清单</CardTitle>
        <CardAction>
          <Mono className="text-caption text-text-3">点击行查看详情</Mono>
        </CardAction>
      </CardHeader>

      <ul className="flex flex-col gap-1">
        {views.map((v) => {
          const id = v.subtask.id;
          const selected = selectedId === id;
          const level = Math.min(6, Math.max(1, v.bloomLevel ?? 1));
          const color = bloomChromatic(level);
          const daily = deepHoursOf({
            durationDays: v.durationDays,
            deepWorkHours: v.deepWorkHours,
          });
          return (
            <li
              key={id}
              className={cn(
                "grid cursor-pointer grid-cols-[6px_20px_minmax(0,1fr)_auto] items-center gap-3",
                "rounded-field border px-3 py-2.5 transition-colors duration-150",
                selected
                  ? "border-bd-check bg-cream-light"
                  : "border-transparent hover:bg-cream-light/70",
              )}
            >
              <span
                className="h-8 w-1.5 rounded-chip-sm"
                style={{ background: color }}
                aria-hidden="true"
              />

              <SubtaskMark
                state={v.state}
                ariaLabel={readOnly ? undefined : v.subtask.completed ? "标记为未完成" : "标记为已完成"}
                title={readOnly ? undefined : v.subtask.completed ? "撤销完成" : "完成此项"}
                onToggle={readOnly ? undefined : () => onToggle(id, v.subtask.completed)}
              >
                {v.subtask.completed ? <Check size={12} strokeWidth={2} /> : null}
              </SubtaskMark>

              <button
                type="button"
                aria-pressed={selected}
                onClick={() => onSelect(id)}
                className="min-w-0 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <span
                  className={cn(
                    "block truncate text-body-lg leading-snug font-bold",
                    "max-sm:overflow-visible max-sm:whitespace-normal",
                    v.state === "done"
                      ? "text-text-3 line-through decoration-bd-check"
                      : "text-ink",
                  )}
                >
                  {v.subtask.title}
                </span>
                <span className="mt-0.5 block text-body-sm text-text-3">
                  {STATE_LABEL[v.state]} · {v.schedule}
                </span>
              </button>

              <div className="flex flex-col items-end gap-0.5 text-right">
                <ChromaticTag level={level} />
                <Mono className="block text-caption whitespace-nowrap text-text-3">
                  {daily.hours}{zh ? " 小时/天" : "h/天"}
                </Mono>
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
