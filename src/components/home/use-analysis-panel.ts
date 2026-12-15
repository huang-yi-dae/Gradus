"use client";
import { useCallback, useMemo, useState } from "react";
import { toast } from "sonner";
import { getTaskRecord, removeTask } from "@/features/tasks/store";
import { DEMO_TASK_ID, isDemoTaskId } from "@/features/demo/demo-task";
import { useArchivedTaskList } from "@/features/tasks/use-tasks";
import { auth } from "@/lib/auth-shim";
import { createTask } from "@/lib/api/tasks";
import type { TaskWithSubtasks } from "@/lib/api/tasks";
import { INIT_STREAM, type AnalysisEntry } from "./analysis-types";
import { getAnalysisRetry } from "./analysis-retry";
import { useAnalysisRunner } from "./use-analysis-runner";
import { useDemoRitual } from "./use-demo-ritual";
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
  const { start: startDemoRitual, stop: stopDemoRitual } = useDemoRitual(setEntries);
  /** 取消所有进行中的规划：真实分析走服务端中止，演示走本地计时清理。 */
  const abortAll = useCallback(() => {
    abort();
    stopDemoRitual();
  }, [abort, stopDemoRitual]);
  const startAnalysis = useCallback(async (goal: string, tags: string[] = []) => {
    if (!goal.trim()) return;
    const userId = auth.user?.id;
    if (!userId) { toast.error("登录状态已失效，请重新登录再新建任务"); return; }
    abortAll(); const tempId = `temp-${Date.now()}`;
    try {
      const task = await createTask(goal.trim(), tags);
      if (auth.user?.id !== userId) return;
      setEntries((items) => [{ taskId: task.id, taskTitle: goal.trim(), rawInput: goal.trim(), tags, stream: INIT_STREAM, task: null }, ...items]);
      setFocusedId(task.id); await run(task.id, goal.trim(), "");
    } catch (error) {
      if (auth.user?.id !== userId) return;
      const errorMsg = error instanceof Error ? error.message : String(error);
      // 建任务失败（容量/操作次数上限等）不能只往右栏塞一条失败条目：
      // 弹层没起来时用户看不到任何反馈，会以为「点了没反应」。
      toast.error("任务没有建起来，规划未开始", { description: errorMsg, duration: 8000 });
      setEntries((items) => [{ taskId: tempId, taskTitle: goal.trim(), rawInput: goal.trim(), tags, stream: { phase: "error", label: "创建失败", errorMsg }, task: null }, ...items]); setFocusedId(tempId);
    }
  }, [abortAll, run]);
  /** 演示流程：本地按四阶段推进动画，全程不请求接口、不消耗规划次数。 */
  const startDemo = useCallback(() => {
    startDemoRitual();
    setFocusedId(DEMO_TASK_ID);
  }, [startDemoRitual]);

  /** 结束演示：清掉示例任务与面板条目，演示到此截止。 */
  const stopDemo = useCallback(() => {
    abortAll();
    removeTask(DEMO_TASK_ID);
    setEntries((items) => items.filter((item) => item.taskId !== DEMO_TASK_ID));
    setFocusedId((current) => (current === DEMO_TASK_ID ? null : current));
    toast.success("演示已结束，示例数据已清除");
  }, [abortAll]);
  const regenAnalysis = useCallback((taskId: string, adjustment: string | Record<string, string>) => {
    const entry = entries.find((item) => item.taskId === taskId);
    if (!entry || getTaskRecord(taskId)?.archivedAt) return;

    // 演示计划不落库：重排走本地推演，不调用 analyze 接口、不消耗额度
    if (isDemoTaskId(taskId)) {
      startDemoRitual({ replan: true });
      setFocusedId(DEMO_TASK_ID);
      return;
    }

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
        } catch (error) {
          if (auth.user?.id !== userId) return;
          const errorMsg = error instanceof Error ? error.message : "任务创建失败，请稍后重试。";
          toast.error("任务没有建起来，规划未开始", { description: errorMsg, duration: 8000 });
          setEntries((items) => items.map((item) => item.taskId === taskId
            ? { ...item, stream: { phase: "error", label: "创建失败", errorMsg } } : item));
        }
      })();
      return;
    }

    abortAll();
    setEntries((items) => items.map((item) => item.taskId === taskId
      ? { ...item, task: null, stream: INIT_STREAM }
      : item));
    setFocusedId(taskId);
    return run(retry.taskId, entry.rawInput, retry.adjustment, typeof adjustment === "object" ? adjustment : undefined);
  }, [abortAll, entries, run, startDemoRitual]);
  /** 任务已建但计划为空（分析中断或刷新后无子任务）：在列表里直接重新触发规划。 */
  const retryEmptyTask = useCallback((task: TaskWithSubtasks) => {
    const goal = task.rawInput?.trim() || task.title;
    const awaiting = task.status === "draft" && !!task.planningBrief?.clarification?.questions?.length;
    if (awaiting) {
      setEntries((items) => items.some((item) => item.taskId === task.id) ? items : [{
        taskId: task.id, taskTitle: task.title, rawInput: goal,
        stream: { ...INIT_STREAM, phase: "clarification", brief: task.planningBrief },
        task,
      }, ...items]);
      setFocusedId(task.id);
      return;
    }
    abortAll();
    setEntries((items) => [{
      taskId: task.id, taskTitle: task.title, rawInput: goal, stream: INIT_STREAM, task: null,
    }, ...items.filter((item) => item.taskId !== task.id)]);
    setFocusedId(task.id);
    void run(task.id, goal, "");
  }, [abortAll, run]);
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
    abortAll();
    setEntries([]);
    setFocusedId(null);
  }, [abortAll]);
  return { reset, entries, focusedId, setFocusedId, startAnalysis, startDemo, stopDemo, regenAnalysis, retryEmptyTask, removeEntry, hydrateFromDB, focusTask, patchSubtaskCompleted };
}

export type AnalysisPanel = ReturnType<typeof useAnalysisPanel>;
