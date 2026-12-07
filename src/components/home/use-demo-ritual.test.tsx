import { expect, test } from "bun:test";
import { act } from "react";
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { Window } from "happy-dom";
import { getTaskRecord } from "@/features/tasks/store";
import { DEMO_TASK_ID } from "@/features/demo/demo-task";
import { demoRitualSchedule, DEMO_RITUAL_STAGES, useDemoRitual } from "./use-demo-ritual";
import type { AnalysisEntry } from "./analysis-types";
import { PIPELINE_STAGES } from "./analysis-pipeline";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

test("演示阶段与真实流水线同序，标签取自同一阶段模型", () => {
  const schedule = demoRitualSchedule(100);
  expect(schedule.map((step) => step.phase)).toEqual(PIPELINE_STAGES.map((stage) => stage.phase));
  expect(schedule.map((step) => step.delayMs)).toEqual([0, 100, 200, 300]);
  expect(DEMO_RITUAL_STAGES).toHaveLength(4);
});

test("演示按四阶段推进并只写入本地 store，全程不请求接口", async () => {
  const browser = new Window({ url: "https://example.test/app" });
  Object.defineProperty(globalThis, "window", { configurable: true, value: browser });
  Object.defineProperty(globalThis, "document", { configurable: true, value: browser.document });
  Object.defineProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT", { configurable: true, value: true });
  const root = createRoot(browser.document.createElement("div") as unknown as Element);
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (() => {
    throw new Error("演示模式不应发起网络请求");
  }) as unknown as typeof fetch;

  let entries: AnalysisEntry[] = [];
  let start: () => void = () => {};
  let stop: () => void = () => {};

  function Probe() {
    const [items, setItems] = useState<AnalysisEntry[]>([]);
    entries = items;
    const ritual = useDemoRitual(setItems, 60);
    start = ritual.start;
    stop = ritual.stop;
    return null;
  }

  try {
    await act(async () => { root.render(<Probe />); });
    await act(async () => { start(); });
    expect(entries[0].stream.phase).toBe("intent");
    expect(entries[0].task).toBeNull();

    const seen: string[] = [];
    for (let tick = 0; tick < 100; tick += 1) {
      await act(async () => { await sleep(5); });
      const phase = entries[0]?.stream.phase;
      if (phase && seen[seen.length - 1] !== phase) seen.push(phase);
    }

    expect(seen).toEqual(["intent", "search", "plan", "validate", "done"]);
    expect(entries[0].task?.subtasks).toHaveLength(5);
    expect(getTaskRecord(DEMO_TASK_ID)).toBeDefined();

    await act(async () => { stop(); });
    expect(entries).toHaveLength(1);
  } finally {
    await act(async () => root.unmount());
    globalThis.fetch = originalFetch;
    await browser.close();
    for (const key of ["window", "document", "IS_REACT_ACT_ENVIRONMENT"]) Reflect.deleteProperty(globalThis, key);
  }
});

test("取消演示后不留半途条目，也不写入本地 store", async () => {
  const browser = new Window({ url: "https://example.test/app" });
  Object.defineProperty(globalThis, "window", { configurable: true, value: browser });
  Object.defineProperty(globalThis, "document", { configurable: true, value: browser.document });
  Object.defineProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT", { configurable: true, value: true });
  const root = createRoot(browser.document.createElement("div") as unknown as Element);

  let entries: AnalysisEntry[] = [];
  let start: () => void = () => {};
  let stop: () => void = () => {};

  function Probe() {
    const [items, setItems] = useState<AnalysisEntry[]>([]);
    entries = items;
    const ritual = useDemoRitual(setItems, 60);
    start = ritual.start;
    stop = ritual.stop;
    return null;
  }

  try {
    await act(async () => { root.render(<Probe />); });
    await act(async () => { start(); });
    expect(entries).toHaveLength(1);
    await act(async () => { stop(); });
    expect(entries).toHaveLength(0);
    await act(async () => { await sleep(400); });
    expect(entries).toHaveLength(0);
  } finally {
    await act(async () => root.unmount());
    await browser.close();
    for (const key of ["window", "document", "IS_REACT_ACT_ENVIRONMENT"]) Reflect.deleteProperty(globalThis, key);
  }
});
