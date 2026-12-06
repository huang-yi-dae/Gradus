"use client";
import { useCallback, useMemo, useState } from "react";
import { getTaskRecord } from "@/features/tasks/store";
import { useArchivedTaskList } from "@/features/tasks/use-tasks";
import { auth } from "@/lib/auth-shim";
import { createTask } from "@/lib/api/tasks";
import type { TaskWithSubtasks } from "@/lib/api/tasks";
import { INIT_STREAM, type AnalysisEntry } from "./analysis-types";
import { getAnalysisRetry } from "./analysis-retry";
import { useAnalysisRunner } from "./use-analysis-runner";
export type { AnalysisEntry, Phase, Resource, StreamState } from "./analysis-types";
export { isRunningPhase, PIPELINE_STAGES, stageIndexOf } from "./analysis-pipeline";

export function useAnalysisPanel() {
  const [cachedEntries, setEntries] = useState<AnalysisEntry[]>([]);
  const [selectedId, setFocusedId] = useState<string | null>(null);
  const archivedTasks = useArchivedTaskList();
  const archivedIds = useMemo(() => new Set(archivedTasks.map((task) => task.id)), [archivedTasks]);
  const entries = useMemo(() => cachedEntries.filter((entry) => !archivedIds.has(entry.taskId)), [cachedEntries, archivedIds]);
  const focusedId = selectedId && archivedIds.has(selectedId) ? null : selectedId;
  if (focusedId !== selectedId) setFocusedId(focusedId);
  const { abort, run } = useAnalysisRunner(setEntries);
  const startAnalysis = useCallback(async (goal: string, tags: string[] = []) => {
    if (!goal.trim()) return;
    const userId = auth.user?.id;
    if (!userId) return;
    abort(); const tempId = `temp-${Date.now()}`;
    try {
      const task = await createTask(goal.trim(), tags);
      if (auth.user?.id !== userId) return;
      setEntries((items) => [{ taskId: task.id, taskTitle: goal.trim(), rawInput: goal.trim(), tags, stream: INIT_STREAM, task: null }, ...items]);
      setFocusedId(task.id); await run(task.id, goal.trim(), "");
    } catch (error) {
      if (auth.user?.id !== userId) return;
      const errorMsg = error instanceof Error ? error.message : String(error);
      setEntries((items) => [{ taskId: tempId, taskTitle: goal.trim(), rawInput: goal.trim(), tags, stream: { phase: "error", label: "创建失败", errorMsg }, task: null }, ...items]); setFocusedId(tempId);
    }
  }, [abort, run]);
  const regenAnalysis = useCallback((taskId: string, adjustment: string | Record<string, string>) => {
    const entry = entries.find((item) => item.taskId === taskId);
    if (!entry || getTaskRecord(taskId)?.archivedAt) return;

    const retry = getAnalysisRetry(entry, typeof adjustment === "string" ? adjustment : "");
    if (retry.kind === "create") {
      setEntries((items) => items.map((item) => item.taskId === taskId
        ? { ...item, stream: { ...INIT_STREAM, phase: "running", label: "正在创建学习目标" } } : item));
      void (async () => {
        const userId = auth.user?.id;
        if (!userId) return;
        try {
          const task = await createTask(retry.goal, retry.tags);
          if (auth.user?.id !== userId) return;
          setEntries((items) => items.map((item) => item.taskId === taskId
            ? { ...item, taskId: task.id, task: { ...task, subtasks: [] } } : item));
          setFocusedId(task.id);
          await run(task.id, retry.goal, "");
        } catch {
          if (auth.user?.id !== userId) return;
          setEntries((items) => items.map((item) => item.taskId === taskId
            ? { ...item, stream: { phase: "error", label: "创建失败", errorMsg: "任务创建失败，请稍后重试。" } } : item));
        }
      })();
      return;
    }

    abort();
    setEntries((items) => items.map((item) => item.taskId === taskId
      ? { ...item, task: null, stream: INIT_STREAM }
      : item));
    setFocusedId(taskId);
    return run(retry.taskId, entry.rawInput, retry.adjustment, typeof adjustment === "object" ? adjustment : undefined);
  }, [abort, entries, run]);
  const removeEntry = useCallback((taskId: string) => { setEntries((items) => items.filter((item) => item.taskId !== taskId)); setFocusedId((current) => current === taskId ? null : current); }, []);
  const hydrateFromDB = useCallback((tasks: TaskWithSubtasks[]) => setEntries((items) => {
    const ids = new Set(items.map((item) => item.taskId));
    const added = tasks.flatMap((task): AnalysisEntry[] => {
      if (ids.has(task.id)) return [];
      const awaiting = task.status === "draft" && !!task.planningBrief?.clarification?.questions?.length;
      if (!task.subtasks.length && !awaiting) return [];
      return [{
        taskId: task.id, taskTitle: task.title, rawInput: task.rawInput || task.title,
        topicCategory: task.subtasks[0]?.topic ?? undefined,
        stream: { ...INIT_STREAM, phase: awaiting ? "clarification" : "done",
          brief: awaiting ? task.planningBrief : undefined }, task,
      }];
    });
    return added.length ? [...items, ...added] : items;
  }), []);
  const focusTask = useCallback((taskId: string) => setFocusedId(taskId), []);
  const patchSubtaskCompleted = useCallback((taskId: string, subtaskId: string, completed: boolean) => setEntries((items) => items.map((item) => item.taskId !== taskId || !item.task ? item : { ...item, task: { ...item.task, subtasks: item.task.subtasks.map((subtask) => subtask.id === subtaskId ? { ...subtask, completed } : subtask) } })), []);
  const reset = useCallback(() => {
    abort();
    setEntries([]);
    setFocusedId(null);
  }, [abort]);
  return { reset, entries, focusedId, setFocusedId, startAnalysis, regenAnalysis, removeEntry, hydrateFromDB, focusTask, patchSubtaskCompleted };
}

export type AnalysisPanel = ReturnType<typeof useAnalysisPanel>;
