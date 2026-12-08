import { expect, test } from "bun:test";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { Window } from "happy-dom";
import { createDemoTask, DEMO_GOAL } from "@/features/demo/demo-task";
import { AiInspector } from "./ai-inspector";
import type { AnalysisEntry } from "./analysis-types";

/**
 * 演示面板的交互约定：修订建议自动写进调整框，不再重复给「填入调整意见 / 忽略」按钮，
 * 演示说明卡排在「按意见重排」之后。
 */
test("演示面板自动填好调整意见，且演示说明卡排在按意见重排之后", async () => {
  const browser = new Window({ url: "https://example.test/app" });
  Object.defineProperty(globalThis, "window", { configurable: true, value: browser });
  Object.defineProperty(globalThis, "document", { configurable: true, value: browser.document });
  Object.defineProperty(globalThis, "HTMLElement", { configurable: true, value: browser.HTMLElement });
  Object.defineProperty(globalThis, "Element", { configurable: true, value: browser.Element });
  Object.defineProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT", { configurable: true, value: true });
  const container = browser.document.body.appendChild(browser.document.createElement("div"));
  const root = createRoot(container as unknown as Element);

  const task = createDemoTask("demo-user");
  const entry: AnalysisEntry = {
    taskId: task.id,
    taskTitle: task.title,
    rawInput: DEMO_GOAL,
    stream: { phase: "done", label: "", errorMsg: "" },
    task,
  };

  try {
    await act(async () => {
      root.render(
        <AiInspector
          entries={[entry]}
          focusedId={task.id}
          setFocusedId={() => {}}
          regenAnalysis={() => {}}
          removeEntry={() => {}}
          onToggleSubtask={() => {}}
          onStopDemo={() => {}}
        />
      );
    });

    const doc = browser.document;
    const adjustment = doc.querySelector<HTMLTextAreaElement>('textarea[aria-label="调整意见"]');
    expect(adjustment?.value).toContain("降低整体强度");

    const labels = [...doc.querySelectorAll("button")].map((node) => node.textContent?.trim() ?? "");
    expect(labels).not.toContain("填入调整意见");
    expect(labels).not.toContain("忽略");

    const html = doc.body.innerHTML;
    const regenIndex = html.indexOf("按意见重排");
    const bannerIndex = html.indexOf("演示模式 · 示例数据");
    expect(regenIndex).toBeGreaterThan(-1);
    expect(bannerIndex).toBeGreaterThan(regenIndex);
  } finally {
    await act(async () => root.unmount());
    await browser.close();
    for (const key of ["window", "document", "HTMLElement", "Element", "IS_REACT_ACT_ENVIRONMENT"]) Reflect.deleteProperty(globalThis, key);
  }
});

