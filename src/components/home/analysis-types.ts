import type { PlanningBrief } from "@/lib/ai/planning-brief";
import type { AnalyzeStage } from "@/lib/ai/analyze-errors";
import type { TaskWithSubtasks } from "@/lib/api/tasks";
import type { TrustableResource } from "@/lib/tavily";

export type Resource = TrustableResource;
export type Phase = "clarification" | "running" | "idle" | "intent" | "search" | "plan" | "validate" | "revise" | "saving" | "done" | "error";

export interface StreamState {
  phase: Phase;
  label: string;
  errorMsg: string;
  /** 失败时所处的阶段（FB-07）：让流水线保留已完成的节点，而不是全部退回未开始 */
  failedFrom?: AnalyzeStage;
  retryable?: boolean;
  brief?: Partial<PlanningBrief>;
}

export interface AnalysisEntry {
  taskId: string;
  taskTitle: string;
  rawInput: string;
  /** 创建失败后重试需要保留原来的任务标签。 */
  tags?: string[];
  topicCategory?: string;
  stream: StreamState;
  task: TaskWithSubtasks | null;
}

export const INIT_STREAM: StreamState = { phase: "idle", label: "", errorMsg: "" };
