import { expect, mock, test } from "bun:test";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { Window } from "happy-dom";
import { loadTasks, resetTasks } from "@/features/tasks/store";
import type { TaskWithSubtasks } from "@/lib/api/tasks";
import { updateCurrentUser } from "@/lib/auth/user-provider";
import { useAnalysisPanel } from "./use-analysis-panel";

test("空计划重新生成走同一任务的 analyze，并恢复面板进度", async () => {
  const browser = new Window({ url: "https://example.test/app" });
  browser.happyDOM.setViewport({ width: 1440, height: 844 });
  const globals = ["window", "document", "HTMLElement"] as const;
  for (const key of globals) Object.defineProperty(globalThis, key, { configurable: true, value: browser[key] });
  Object.defineProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT", { configurable: true, value: true });
  const container = browser.document.body.appendChild(browser.document.createElement("div"));
  const root = createRoot(container as unknown as Element);
  const originalFetch = globalThis.fetch;
  const requests: string[] = [];
  let resolveAnalyze!: (response: Response) => void;
  globalThis.fetch = mock(async (input: RequestInfo | URL) => {
    const url = String(input);
    requests.push(url);
    if (url.endsWith("/analyze")) {
      return new Promise<Response>((resolve) => { resolveAnalyze = resolve; });
    }
    return Response.json({ error: "unexpected" }, { status: 422 });
  }) as unknown as typeof fetch;

  let panel!: ReturnType<typeof useAnalysisPanel>;
  function Probe() {
    panel = useAnalysisPanel();
    return null;
  }
  const emptyTask = {
    id: "empty-task",
    title: "数据分析",
    rawInput: "一个月内掌握数据分析",
    status: "active",
    planningBrief: {},
    tags: "[]",
    createdAt: new Date("2026-12-14T00:00:00.000Z"),
    subtasks: [],
  } as unknown as TaskWithSubtasks;
  const awaitingTask = {
    id: "draft-task",
    title: "学习 R 语言",
    rawInput: "学好 R",
    status: "draft",
    planningBrief: { clarification: { questions: ["每周几小时？"], answers: {} } },
    tags: "[]",
    createdAt: new Date("2026-12-14T01:00:00.000Z"),
    subtasks: [],
  } as unknown as TaskWithSubtasks;

  try {
    updateCurrentUser({ id: "retry-user", name: "Test", email: "retry@example.test" });
    await act(async () => { root.render(<Probe />); });
    await act(async () => {
      loadTasks([emptyTask, awaitingTask]);
      panel.hydrateFromDB([emptyTask, awaitingTask]);
    });
    expect(panel.entries.some((entry) => entry.taskId === "empty-task")).toBe(false);

    await act(async () => { panel.retryEmptyTask(emptyTask); });
    expect(requests).toEqual(["/api/tasks/empty-task/analyze"]);
    expect(panel.focusedId).toBe("empty-task");
    expect(panel.entries.find((entry) => entry.taskId === "empty-task")?.stream.phase).toBe("running");

    await act(async () => {
      resolveAnalyze(Response.json({ error: "额度不足" }, { status: 403 }));
    });
    expect(panel.entries.find((entry) => entry.taskId === "empty-task")?.stream.phase).toBe("error");

    await act(async () => { panel.retryEmptyTask(awaitingTask); });
    expect(requests).toEqual(["/api/tasks/empty-task/analyze"]);
    expect(panel.focusedId).toBe("draft-task");
    expect(panel.entries.find((entry) => entry.taskId === "draft-task")?.stream.phase).toBe("clarification");
  } finally {
    await act(async () => root.unmount());
    resetTasks();
    updateCurrentUser(null);
    globalThis.fetch = originalFetch;
    await browser.close();
    for (const key of [...globals, "IS_REACT_ACT_ENVIRONMENT"]) Reflect.deleteProperty(globalThis, key);
  }
});
