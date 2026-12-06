import type { AnalyzeStage } from "@/lib/ai/analyze-errors";
import type { Phase } from "./analysis-types";

export interface PipelineStage { key: string; phase: Phase; label: string; hint: string; }
export const PIPELINE_STAGES: PipelineStage[] = [
  { key: "intent", phase: "intent", label: "意图解析", hint: "INTENT" },
  { key: "search", phase: "search", label: "资源检索", hint: "RESOURCE" },
  { key: "plan", phase: "plan", label: "计划生成", hint: "PLAN" },
  { key: "validate", phase: "validate", label: "核查修订", hint: "VALIDATE" },
];

const STAGE_LABELS: Record<AnalyzeStage, string> = {
  intent: "意图解析", search: "资源检索", plan: "计划生成", validate: "计划核查",
  revise: "计划修订", saving: "保存计划",
};

export function runningAnalysisLabel() {
  return "AI 正在分析，耗时取决于模型与目标复杂度";
}

export function analysisStageLabel(stage: AnalyzeStage): string {
  return STAGE_LABELS[stage];
}

export function failedStageLabel(stage?: AnalyzeStage): string {
  return stage ? `${STAGE_LABELS[stage]}未完成` : "分析失败";
}

export function stageIndexOf(phase: Phase): number {
  if (phase === "done") return PIPELINE_STAGES.length;
  if (phase === "revise" || phase === "saving") return PIPELINE_STAGES.length - 1;
  return PIPELINE_STAGES.findIndex((stage) => stage.phase === phase);
}

export function isRunningPhase(phase: Phase): boolean {
  return phase !== "clarification" && phase !== "idle" && phase !== "done" && phase !== "error";
}
