"use client";

/**
 * 四阶段流水线（《品牌与产品设计说明》§3 屏三：意图解析 → 资源检索 → 计划生成 → 核查修订）。
 * 步骤状态完全由 useAnalysisPanel 的 stream.phase 推导，不编造进度数值。
 */

import { failedStageLabel } from "./analysis-pipeline";
import { Check, X } from "lucide-react";
import { Mono } from "@/components/ui/eyebrow";
import { AiPipelineNode, type PipelineSize, type PipelineState } from "./ai-pipeline-node";
import {
  PIPELINE_STAGES,
  stageIndexOf,
  type StreamState,
} from "./use-analysis-panel";

interface Props {
  stream: StreamState;
  /** 节点宽度档位：窄容器（380px AI 卡 / 350px 右栏）用 md，移动抽屉用 sm */
  size?: PipelineSize;
}

export function AiPipelineSteps({ stream, size = "lg" }: Props) {
  const stageIdx = stageIndexOf(stream.phase);
  const isError = stream.phase === "error";
  const finished = stream.phase === "done";
  // FB-07：失败时保留已完成的节点，只把卡住的那一段标成中断
  const failedIdx = isError && stream.failedFrom ? stageIndexOf(stream.failedFrom) : -1;

  return (
    <div className="mb-3 flex flex-col gap-2">
      <div className="flex items-start">
        {PIPELINE_STAGES.map((stage, i) => {
          const done = isError ? i < failedIdx : stageIdx > i || finished;
          const live = !isError && !finished && stageIdx === i;
          const failed = isError && i === failedIdx;
          const state: PipelineState = done ? "done" : live ? "live" : failed ? "failed" : "idle";
          return (
            <AiPipelineNode
              key={stage.key}
              state={state}
              size={size}
              label={stage.label}
              hint={stage.hint}
              hasLine={i < PIPELINE_STAGES.length - 1}
              mark={done ? <Check size={14} strokeWidth={2} aria-hidden /> : failed ? <X size={14} strokeWidth={2} aria-hidden /> : i + 1}
            />
          );
        })}
      </div>
      <div role="status">
        {isError ? (
          <Mono className="text-error">{failedStageLabel(stream.failedFrom)}</Mono>
        ) : finished ? (
          <Mono className="text-text-2">{PIPELINE_STAGES.length} / {PIPELINE_STAGES.length} 已完成</Mono>
        ) : stream.label && <p className="text-body text-text-2">{stream.label}</p>}
      </div>
    </div>
  );
}
