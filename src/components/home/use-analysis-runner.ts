import { useCallback, useRef } from "react";
import { postAnalyze } from "@/lib/api/analyze";
import { getTask } from "@/lib/api/tasks";
import type { TaskWithSubtasks } from "@/lib/api/tasks";
import { auth } from "@/lib/auth-shim";
import type { AnalyzeStage } from "@/lib/ai/analyze-errors";
import { analysisStageLabel, runningAnalysisLabel } from "./analysis-pipeline";
import type { AnalysisEntry, StreamState } from "./analysis-types";

type SetEntries = React.Dispatch<React.SetStateAction<AnalysisEntry[]>>;

export function useAnalysisRunner(setEntries: SetEntries) {
  const active = useRef<{ controller: AbortController; taskId: string; userId: string; stage?: AnalyzeStage } | null>(null);
  const abort = useCallback(() => {
    const previous = active.current;
    if (!previous) return;
    active.current = null;
    previous.controller.abort();
    if (auth.user?.id !== previous.userId) return;
    setEntries((items) => items.map((item) => item.taskId === previous.taskId
      ? { ...item, stream: { ...item.stream, phase: "error", errorMsg: "规划已取消，可重新尝试。", failedFrom: previous.stage, retryable: true } }
      : item));
  }, [setEntries]);

  const run = useCallback(async (taskId: string, goal: string, adjustment: string, answers?: Record<string, string>) => {
    const userId = auth.user?.id;
    if (!userId) return;
    abort();
    const ctrl = new AbortController();
    const execution: NonNullable<typeof active.current> = { controller: ctrl, taskId, userId };
    active.current = execution;
    const current = () => !ctrl.signal.aborted && auth.user?.id === userId;
    const patch = (stream: Partial<StreamState>) => {
      if (!current()) return;
      setEntries((items) => items.map((item) => item.taskId === taskId
        ? { ...item, stream: { ...item.stream, ...stream } }
        : item));
    };
    patch({ phase: "running", label: runningAnalysisLabel(), errorMsg: "", failedFrom: undefined, retryable: undefined });

    try {
      const outcome = await postAnalyze(taskId, {
        adjustment: adjustment || undefined, answers, signal: ctrl.signal,
        onStage(stage) {
          execution.stage = stage;
          patch({ phase: stage, label: analysisStageLabel(stage) });
        },
      });
      if (!current()) return;
      if (!outcome.ok) {
        patch({ phase: "error", errorMsg: outcome.message,
          failedFrom: outcome.failure?.stage ?? execution.stage, retryable: outcome.failure?.retryable });
        return;
      }

      if (outcome.kind === "clarification") {
        patch({ phase: "clarification", label: "等待你的回答",
          brief: { ...outcome.brief, clarification: { ...outcome.brief.clarification, questions: outcome.questions } } });
        return;
      }
      const result = outcome.result;
      let task = await getTask(taskId).catch(() => null);
      if (!current()) return;
      if (!task?.subtasks.length && result.subtasks?.length) {
        task = {
          id: taskId, userId, planningBrief: result.planningBrief ?? {}, title: result.taskName || goal, rawInput: result.rawInput || goal,
          totalDays: result.totalDays || 1, status: "done", startDate: result.startDate ? new Date(result.startDate) : new Date(),
          createdAt: new Date(), updatedAt: new Date(), subtasks: result.subtasks,
        } as TaskWithSubtasks;
      }
      setEntries((items) => items.map((item) => item.taskId === taskId
        ? { ...item, task, taskTitle: result.taskName || item.taskTitle,
            rawInput: result.rawInput || item.rawInput, stream: { ...item.stream, phase: "done", brief: undefined } }
        : item));
      void auth.refresh().catch(() => {});
    } catch {
      patch({ phase: "error", failedFrom: execution.stage, errorMsg: "分析未能完成，请稍后重试。" });
    } finally {
      if (active.current?.controller === ctrl) active.current = null;
    }
  }, [abort, setEntries]);
  return { abort, run };
}
