"use client";

import { useChinese } from "@/components/i18n/use-chinese";

import { Check, X } from "lucide-react";

import { cn } from "@/utils/utils";
import type { NodeState } from "./ritual-phases";

interface PipelineNodeProps {
  /** 1 起的序号，已完成时改画勾 */
  index: number;
  state: NodeState;
  name: string;
  /** 节点下的等宽眉题，如 STAGE 1 */
  eyebrow: string;
}

/**
 * AI 规划流水线节点（§3 屏三 `.pnode`）：36px 圆心 + 阶段名 + 等宽眉题。
 * 三态与设计稿一致：已完成墨底反白 / 进行中黄底 + 5px 黄色光晕 / 待办细描边。
 */
export function PipelineNode({ index, state, name, eyebrow }: PipelineNodeProps) {
  const zh = useChinese();
  return (
    <div
      aria-current={state === "live" ? "step" : undefined}
      data-stage-state={state}
      className="flex w-[96px] min-w-0 flex-col items-center gap-1.5 text-center"
    >
      <i
        className={cn(
          "grid h-9 w-9 place-items-center rounded-full hairline font-mono text-body font-bold not-italic",
          "motion-safe:transition-[background-color,border-color,color,box-shadow] duration-300 ease-out",
          state === "todo" && "border-bd-check bg-white text-text-3",
          state === "done" && "border-ink bg-ink text-cream",
          state === "failed" && "border-error bg-card text-error",
          state === "live" &&
            "border-accent bg-accent text-ink ring-[5px] ring-accent-soft motion-safe:animate-pulse"
        )}
      >
        {state === "failed" ? <X size={14} strokeWidth={2} aria-hidden="true" /> : state === "done" ? <Check size={14} strokeWidth={2} aria-hidden="true" /> : index}
      </i>
      <b
        className={cn(
          "text-body-sm font-bold motion-safe:transition-colors duration-300",
          state === "todo" ? "text-text-3" : "text-ink"
        )}
      >
        {name}
      </b>
      <span className="font-mono text-[9px] font-medium tracking-[.05em] text-text-3">
        {zh ? `第 ${index} 阶段` : eyebrow}
      </span>
    </div>
  );
}
