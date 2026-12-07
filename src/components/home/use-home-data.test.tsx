import { expect, mock, test } from "bun:test";
import { Window } from "happy-dom";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { getTasksSnapshot, resetTasks, upsertTaskWithSubtasks } from "@/features/tasks/store";
import { createDemoTask, DEMO_TASK_ID } from "@/features/demo/demo-task";
import { useHomeData } from "./use-home-data";
import type { AnalysisEntry } from "./analysis-types";

test("账号 A 的迟到响应不能覆盖 B 的任务与加载状态", async () => {
  const browser = new Window({ url: "https://example.test/app" });
  Object.defineProperty(globalThis, "window", { configurable: true, value: browser });
  Object.defineProperty(globalThis, "document", { configurable: true, value: browser.document });
  Object.defineProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT", { configurable: true, value: true });
  const container = browser.document.createElement("div");
  const root = createRoot(container as unknown as Element);
  const originalFetch = globalThis.fetch;
  const pending: Array<{ respond: (response: Response) => void; signal?: AbortSignal | null }> = [];
  globalThis.fetch = mock((_url: unknown, init?: RequestInit) => new Promise<Response>((respond) => {
    pending.push({ respond, signal: init?.signal });
  })) as unknown as typeof fetch;
  const hydrate = mock();
  const reset = mock();

  function Probe({ userId }: { userId: string }) {
    const { fetching } = useHomeData({ userId, entries: [], hydrateFromDB: hydrate, onLoggedOut: reset });
    return <p>{String(fetching)}</p>;
  }

  try {
    await act(async () => { root.render(<Probe userId="a" />); });
    await act(async () => { await new Promise((done) => setTimeout(done, 10)); });
    await act(async () => { root.render(<Probe userId="b" />); });
    await act(async () => { await new Promise((done) => setTimeout(done, 10)); });
    expect(pending[0].signal?.aborted).toBe(true);
    expect(reset).toHaveBeenCalledTimes(1);
    await act(async () => {
      pending[1].respond(Response.json([{ id: "task-b", title: "B", createdAt: "2026-12-01T00:00:00Z", subtasks: [] }]));
    });
    await act(async () => {
      pending[0].respond(Response.json([{ id: "task-a", title: "A", createdAt: "2026-12-01T00:00:00Z", subtasks: [] }]));
    });
    expect(hydrate).toHaveBeenCalledTimes(1);
    expect(hydrate.mock.calls[0][0][0].id).toBe("task-b");
    expect(getTasksSnapshot().taskList.map((task) => task.id)).toEqual(["task-b"]);
    expect(container.textContent).toBe("false");
  } finally {
    await act(async () => root.unmount());
    globalThis.fetch = originalFetch;
    resetTasks();
    await browser.close();
    for (const key of ["window", "document", "IS_REACT_ACT_ENVIRONMENT"]) Reflect.deleteProperty(globalThis, key);
  }
});

test("演示条目跑完不触发整表重载，演示任务在整表重载后仍然保留", async () => {
  const browser = new Window({ url: "https://example.test/app" });
  Object.defineProperty(globalThis, "window", { configurable: true, value: browser });
  Object.defineProperty(globalThis, "document", { configurable: true, value: browser.document });
  Object.defineProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT", { configurable: true, value: true });
  const container = browser.document.createElement("div");
  const root = createRoot(container as unknown as Element);
  const originalFetch = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = mock(async () => {
    calls += 1;
    return Response.json([{ id: "task-real", title: "真实计划", createdAt: "2026-12-01T00:00:00Z", subtasks: [] }]);
  }) as unknown as typeof fetch;
  const hydrate = mock();
  const reset = mock();

  const demoEntry = (phase: string): AnalysisEntry[] => [{
    taskId: DEMO_TASK_ID, taskTitle: "演示计划", rawInput: "演示",
    stream: { phase: phase as AnalysisEntry["stream"]["phase"], label: "", errorMsg: "" }, task: null,
  }];

  function Probe({ entries }: { entries: AnalysisEntry[] }) {
    useHomeData({ userId: "u", entries, hydrateFromDB: hydrate, onLoggedOut: reset });
    return null;
  }

  try {
    await act(async () => { root.render(<Probe entries={demoEntry("intent")} />); });
    await act(async () => { await new Promise((done) => setTimeout(done, 20)); });
    expect(calls).toBe(1);

    upsertTaskWithSubtasks(createDemoTask("u"));
    expect(getTasksSnapshot().taskList.map((task) => task.id)).toContain(DEMO_TASK_ID);

    await act(async () => { root.render(<Probe entries={demoEntry("done")} />); });
    await act(async () => { await new Promise((done) => setTimeout(done, 30)); });
    expect(calls).toBe(1);
    expect(getTasksSnapshot().taskList.map((task) => task.id)).toContain(DEMO_TASK_ID);
  } finally {
    await act(async () => root.unmount());
    globalThis.fetch = originalFetch;
    resetTasks();
    await browser.close();
    for (const key of ["window", "document", "IS_REACT_ACT_ENVIRONMENT"]) Reflect.deleteProperty(globalThis, key);
  }
});
