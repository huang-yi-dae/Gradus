"use client";

import { useChinese } from "@/components/i18n/use-chinese";

import { Card } from "@/components/ui/card";
import { Eyebrow, Mono } from "@/components/ui/eyebrow";
import { analysisStageLabel } from "@/components/home/analysis-pipeline";
import type { Phase } from "@/components/home/analysis-types";
import { nodeState, RITUAL_STAGES, stageIndexOf } from "./ritual-phases";
import { ProgressBar } from "./progress-bar";

interface RitualStageCardProps {
  phase: Phase;
  goal: string;
  failedFrom?: Phase;
}

/** 当前阶段卡：显示真实阶段，不按耗时伪造百分比。 */
export function RitualStageCard({ phase, goal, failedFrom }: RitualStageCardProps) {
  const zh = useChinese();
  // `stageIndexOf` 对 idle/running/clarification 返回 -1（它们不对应任何流水线阶段），
  // 直接用它取数组会拿到 undefined 并在读 `stage.desc` 时崩掉整页，所以两侧都必须夹紧。
  const rawIndex = stageIndexOf(phase === "error" && failedFrom ? failedFrom : phase);
  const index = Math.max(0, Math.min(rawIndex, RITUAL_STAGES.length - 1));
  const stage = RITUAL_STAGES[index];
  const activeIndex = Math.max(stageIndexOf(phase), 0);
  const doneCount = RITUAL_STAGES.filter((_, i) => nodeState(i, phase, failedFrom) === "done").length;
  const remaining = Math.max(RITUAL_STAGES.length - doneCount, 0);
  const label = phase === "revise" ? "计划修订" : phase === "saving" ? "保存计划"
    : phase === "error" ? "分析中断" : phase === "clarification" ? "等待补充目标"
    : phase === "done" ? "规划完成" : phase === "idle" || phase === "running" ? "等待启动" : analysisStageLabel(phase);

  const stats: Array<{ value: string; label: string }> = [
    { value: `${doneCount} / ${RITUAL_STAGES.length}`, label: "已完成阶段" },
    { value: phase === "saving" ? "正在落库" : phase === "done" ? "规划完成" : label, label: "真实状态" },
    { value: phase === "done" || phase === "error" ? "0" : `${remaining}`, label: "剩余阶段" },
  ];

  return (
    <Card tone="soft" className="gap-0 px-[18px] py-3.5">
      <div className="mb-[9px] flex items-baseline justify-between gap-3">
        <Eyebrow>{zh ? `第 ${Math.min(activeIndex + 1, 4)} 阶段` : `Stage ${Math.min(activeIndex + 1, 4)}`} · {label}</Eyebrow>
        <Mono className="text-text-3">{phase === "error" ? "已暂停" : phase === "done" ? "4 / 4" : "进行中"}</Mono>
      </div>
      <ProgressBar percent={RITUAL_STAGES.length ? (doneCount / RITUAL_STAGES.length) * 100 : 0} label="已完成规划阶段" />
      <p className="mt-[9px] line-clamp-1 text-body text-ink" title={goal}>{goal}</p>
      <p className="mt-1 text-body leading-[20px] text-text-2">{zh ? stage.desc.replace("Bloom ", "布鲁姆").replace("URL ", "链接") : stage.desc}</p>
      <div className="mt-[11px] grid grid-cols-3 gap-px overflow-hidden rounded-icon border border-bd-field bg-bd-field">
        {stats.map((s) => (
          <div key={s.label} className="min-w-0 bg-white p-[7px] text-center">
            <b className="block truncate text-body font-bold">{s.value}</b>
            <Mono className="mt-[3px] block text-2xs text-text-3">{s.label}</Mono>
          </div>
        ))}
      </div>
    </Card>
  );
}
