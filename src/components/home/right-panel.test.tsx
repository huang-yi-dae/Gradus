import { expect, test } from "bun:test";
import { Window } from "happy-dom";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { RightPanel } from "./right-panel";

for (const width of [1440, 390]) {
  test(`聚焦 AI 显式展开面板，视口 ${width}px`, async () => {
    const browser = new Window({ url: "https://example.test/app" });
    browser.happyDOM.setViewport({ width, height: 844 });
    const globals = ["window", "document", "HTMLElement"] as const;
    for (const key of globals) Object.defineProperty(globalThis, key, { configurable: true, value: browser[key] });
    Object.defineProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT", { configurable: true, value: true });
    const container = browser.document.createElement("div");
    browser.document.body.appendChild(container);
    const root = createRoot(container as unknown as Element);
    const noop = () => {};
    async function render(revealRequestId: number) {
      await act(async () => {
        root.render(<RightPanel defaultCollapsed revealRequestId={revealRequestId} entries={[]} focusedId={null}
          setFocusedId={noop} regenAnalysis={noop} removeEntry={noop} onToggleSubtask={noop} />);
      });
    }
    try {
      await render(0);
      expect(browser.document.querySelector("button[aria-expanded]")?.getAttribute("aria-expanded")).toBe("false");
      await render(1);
      if (width < 640) expect(Boolean(browser.document.querySelector('[role="dialog"]'))).toBe(true);
      else expect(browser.document.querySelector("button[aria-expanded]")?.getAttribute("aria-expanded")).toBe("true");
    } finally {
      await act(async () => root.unmount());
      await browser.close();
      for (const key of [...globals, "IS_REACT_ACT_ENVIRONMENT"]) Reflect.deleteProperty(globalThis, key);
    }
  });
}
