import { expect, test } from "bun:test";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { Window } from "happy-dom";
import type { Phase } from "@/components/home/analysis-types";
import { RitualStageCard } from "./ritual-stage-card";

/**
 * 回归：`phase` 取到不对应任何流水线阶段的值（新建任务时的 running、
 * 等待补充时的 clarification、没有 failedFrom 的 error）时，阶段卡不能取到
 * undefined 阶段再读 `desc` 崩掉整页。
 */
const PHASES: Phase[] = ["idle", "running", "clarification", "error", "intent", "done"];

test("阶段卡对非流水线阶段不崩，且始终显示真实阶段说明", async () => {
  const browser = new Window({ url: "https://example.test/app" });
  Object.defineProperty(globalThis, "window", { configurable: true, value: browser });
  Object.defineProperty(globalThis, "document", { configurable: true, value: browser.document });
  Object.defineProperty(globalThis, "HTMLElement", { configurable: true, value: browser.HTMLElement });
  Object.defineProperty(globalThis, "Element", { configurable: true, value: browser.Element });
  Object.defineProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT", { configurable: true, value: true });

  for (const phase of PHASES) {
    const container = browser.document.body.appendChild(browser.document.createElement("div"));
    const root = createRoot(container as unknown as Element);
    try {
      await act(async () => {
        root.render(<RitualStageCard phase={phase} goal="学会 React 状态管理" />);
      });
      const text = container.textContent ?? "";
      // 取不到对应阶段时退回第一阶段说明，且不会渲染成「第 0 阶段」
      expect(text).toContain(phase === "done" ? "核查认知跳跃" : "从目标原文里解析");
      expect(text).not.toContain("第 0 阶段");
    } finally {
      await act(async () => root.unmount());
      container.remove();
    }
  }
});
