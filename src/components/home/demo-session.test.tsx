import { expect, test } from "bun:test";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { Window } from "happy-dom";
import { getTaskRecord, resetTasks } from "@/features/tasks/store";
import { DEMO_TASK_ID } from "@/features/demo/demo-task";
import { useAnalysisPanel } from "./use-analysis-panel";
import type { AnalysisPanel } from "./use-analysis-panel";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** 挂一个探针组件，把面板 API 暴露给测试 */
function mountPanel(root: { render: (node: React.ReactNode) => void }, browser: Window) {
  let panel: AnalysisPanel | undefined;
  function Probe() {
    panel = useAnalysisPanel();
    return null;
  }
  void root;
  void browser;
  return { get panel() { return panel; }, Probe };
}

test("演示重排走本地：不请求接口，且重排后工时降到 4 小时以内", async () => {
  const browser = new Window({ url: "https://example.test/app" });
  Object.defineProperty(globalThis, "window", { configurable: true, value: browser });
  Object.defineProperty(globalThis, "document", { configurable: true, value: browser.document });
  Object.defineProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT", { configurable: true, value: true });
  const root = createRoot(browser.document.createElement("div") as unknown as Element);
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (() => {
    throw new Error("演示重排不应发起网络请求");
  }) as unknown as typeof fetch;

  const probe = mountPanel(root as never, browser);

  try {
    await act(async () => { root.render(<probe.Probe />); });
    await act(async () => { probe.panel?.startDemo(); });
    expect(probe.panel?.entries[0].stream.phase).toBe("intent");

    await act(async () => { await sleep(4200); });
    expect(probe.panel?.entries[0].stream.phase).toBe("done");
    const baseDays = probe.panel?.entries[0].task?.totalDays ?? 0;

    await act(async () => { probe.panel?.regenAnalysis(DEMO_TASK_ID, "降低整体强度"); });
    expect(probe.panel?.entries[0].stream.phase).not.toBe("done");
    await act(async () => { await sleep(4200); });

    const entry = probe.panel?.entries[0];
    expect(entry?.stream.phase).toBe("done");
    expect(entry?.task?.totalDays).toBeGreaterThan(baseDays);
    for (const subtask of entry?.task?.subtasks ?? []) {
      expect(subtask.deepWorkHours ?? 0).toBeLessThanOrEqual(4);
    }
  } finally {
    await act(async () => root.unmount());
    globalThis.fetch = originalFetch;
    resetTasks();
    await browser.close();
    for (const key of ["window", "document", "IS_REACT_ACT_ENVIRONMENT"]) Reflect.deleteProperty(globalThis, key);
  }
}, 30000);

test("结束演示会清掉示例任务与面板条目", async () => {
  const browser = new Window({ url: "https://example.test/app" });
  Object.defineProperty(globalThis, "window", { configurable: true, value: browser });
  Object.defineProperty(globalThis, "document", { configurable: true, value: browser.document });
  Object.defineProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT", { configurable: true, value: true });
  const root = createRoot(browser.document.createElement("div") as unknown as Element);
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (() => {
    throw new Error("演示不应发起网络请求");
  }) as unknown as typeof fetch;

  const probe = mountPanel(root as never, browser);

  try {
    await act(async () => { root.render(<probe.Probe />); });
    await act(async () => { probe.panel?.startDemo(); });
    await act(async () => { await sleep(4200); });
    expect(getTaskRecord(DEMO_TASK_ID)).toBeDefined();

    await act(async () => { probe.panel?.stopDemo(); });
    expect(probe.panel?.entries).toHaveLength(0);
    expect(getTaskRecord(DEMO_TASK_ID)).toBeUndefined();
  } finally {
    await act(async () => root.unmount());
    globalThis.fetch = originalFetch;
    resetTasks();
    await browser.close();
    for (const key of ["window", "document", "IS_REACT_ACT_ENVIRONMENT"]) Reflect.deleteProperty(globalThis, key);
  }
}, 30000);
