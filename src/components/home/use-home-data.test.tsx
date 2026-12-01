import { expect, mock, test } from "bun:test";
import { Window } from "happy-dom";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { getTasksSnapshot, resetTasks } from "@/features/tasks/store";
import { useHomeData } from "./use-home-data";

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
