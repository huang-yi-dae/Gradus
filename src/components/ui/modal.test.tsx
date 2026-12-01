import { afterEach, beforeEach, expect, mock, test } from "bun:test";
import { Window } from "happy-dom";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { Modal } from "./modal";

let browser: Window;
let root: Root;
let trigger: ReturnType<Window["document"]["createElement"]>;

beforeEach(() => {
  browser = new Window({ url: "https://example.test" });
  Object.defineProperty(globalThis, "window", { configurable: true, value: browser });
  Object.defineProperty(globalThis, "document", { configurable: true, value: browser.document });
  Object.defineProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT", { configurable: true, value: true });
  trigger = browser.document.createElement("button");
  const container = browser.document.createElement("div");
  browser.document.body.append(trigger, container);
  root = createRoot(container as unknown as Element);
  trigger.focus();
});

afterEach(async () => {
  await act(async () => root.unmount());
  await browser.close();
  for (const key of ["window", "document", "IS_REACT_ACT_ENVIRONMENT"]) Reflect.deleteProperty(globalThis, key);
});

test("Tab 在边界处循环，关闭后还原触发按钮焦点", async () => {
  const onClose = mock();
  await act(async () => {
    root.render(<Modal open onClose={onClose}><button id="first">一</button><button id="last">二</button></Modal>);
  });
  const first = browser.document.getElementById("first")!;
  const last = browser.document.getElementById("last")!;
  last.focus();
  last.dispatchEvent(new browser.KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true }));
  expect(browser.document.activeElement === first).toBe(true);
  first.dispatchEvent(new browser.KeyboardEvent("keydown", { key: "Tab", shiftKey: true, bubbles: true, cancelable: true }));
  expect(browser.document.activeElement === last).toBe(true);
  await act(async () => { root.render(null); });
  expect(browser.document.activeElement === trigger).toBe(true);
});

test("叠加时只由视觉最上层处理 Escape，即使低层先注册", async () => {
  const closeLower = mock();
  const closeUpper = mock();
  await act(async () => {
    root.render(<><Modal open layer="detail" onClose={closeLower} /><Modal open layer="confirm" onClose={closeUpper} /></>);
  });
  browser.document.activeElement?.dispatchEvent(new browser.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  expect(closeLower).not.toHaveBeenCalled();
  expect(closeUpper).toHaveBeenCalledTimes(1);
});
