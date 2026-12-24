"use client";

import { useCallback, useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { getTasksWithSubtasks, type TaskWithSubtasks } from "@/lib/api/tasks";
import { DEMO_TASK_ID, isDemoTaskId } from "@/features/demo/demo-task";
import { getTaskWithSubtasks, loadTasks, resetTasks, upsertTaskWithSubtasks } from "@/features/tasks/store";
import type { AnalysisEntry } from "./analysis-types";

interface HomeDataOpts {
  userId: string | null;
  initialTasks?: TaskWithSubtasks[];
  initialTasksUserId?: string | null;
  entries: AnalysisEntry[];
  hydrateFromDB: (tasks: Awaited<ReturnType<typeof getTasksWithSubtasks>>) => void;
  onLoggedOut: () => void;
}

export function useHomeData({
  userId,
  initialTasks,
  initialTasksUserId = null,
  entries,
  hydrateFromDB,
  onLoggedOut,
}: HomeDataOpts) {
  const canHydrateInitial = Boolean(
    userId && initialTasks && initialTasksUserId === userId,
  );
  const [status, setStatus] = useState<{ userId: string; state: "loading" | "ready" | "error" } | null>(
    () => (canHydrateInitial && userId ? { userId, state: "ready" } : null),
  );
  const account = useRef<string | null | undefined>(undefined);
  const hydratedInitialFor = useRef<string | null>(null);
  const request = useRef<{ sequence: number; controller?: AbortController }>({ sequence: 0 });
  const prevPhases = useRef(new Map<string, string>());
  const resetUi = useEffectEvent(onLoggedOut);
  const hydratePanel = useEffectEvent(hydrateFromDB);

  const loadSubtasks = useCallback(async () => {
    if (!userId || account.current !== userId) return;
    request.current.controller?.abort();
    const controller = new AbortController();
    const sequence = request.current.sequence + 1;
    request.current = { sequence, controller };
    const current = () => account.current === userId && request.current.sequence === sequence
      && !controller.signal.aborted;
    setStatus({ userId, state: "loading" });
    try {
      const tasks = await getTasksWithSubtasks(controller.signal);
      if (!current()) return;
      // 演示任务只存在于客户端 store：整表重载会清空 store，重载前先取出、重载后再放回
      const demoTask = getTaskWithSubtasks(DEMO_TASK_ID);
      loadTasks(tasks);
      if (demoTask) upsertTaskWithSubtasks(demoTask);
      hydrateFromDB(tasks);
      setStatus({ userId, state: "ready" });
    } catch {
      if (current()) setStatus({ userId, state: "error" });
    }
  }, [hydrateFromDB, userId]);

  useLayoutEffect(() => {
    if (account.current !== userId) {
      const changed = account.current !== undefined;
      account.current = userId;
      if (canHydrateInitial && initialTasks && userId && hydratedInitialFor.current !== userId) {
        hydratedInitialFor.current = userId;
        const demoTask = getTaskWithSubtasks(DEMO_TASK_ID);
        loadTasks(initialTasks);
        if (demoTask) upsertTaskWithSubtasks(demoTask);
      } else {
        resetTasks();
      }
      prevPhases.current.clear();
      if (changed) resetUi();
    }
    return () => request.current.controller?.abort();
  }, [userId, canHydrateInitial, initialTasks]);

  useEffect(() => {
    if (!userId) return;
    if (canHydrateInitial && initialTasks && hydratedInitialFor.current === userId) {
      hydratePanel(initialTasks);
      return;
    }
    void loadSubtasks();
  }, [loadSubtasks, userId, canHydrateInitial, initialTasks]);

  const fetching = !!userId && (status?.userId !== userId || status.state === "loading");
  const loadError = status?.userId === userId && status.state === "error";

  useEffect(() => {
    const previous = prevPhases.current;
    prevPhases.current = new Map(entries.map((entry) => [entry.taskId, entry.stream.phase]));
    const completed = entries.some((entry) => {
      // 演示计划不落库：完成时不触发整表重载，避免多打一次 /api/tasks
      if (isDemoTaskId(entry.taskId)) return false;
      const before = previous.get(entry.taskId);
      return entry.stream.phase === "done" && before !== undefined && before !== "done";
    });
    if (!completed || !userId || fetching) return;
    void loadSubtasks();
  }, [entries, fetching, loadSubtasks, userId]);

  return { fetching, loadError, loadSubtasks };
}
