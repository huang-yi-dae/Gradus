import { expect, mock, test } from "bun:test";
import { Window } from "happy-dom";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { updateCurrentUser } from "@/lib/auth/user-provider";
import { NewTaskInput } from "./new-task-input";

test("零额度时新建按钮和回车都不提交", async () => {
  const browser = new Window({ url: "https://example.test/app" });
  const globals = {
    window: browser, document: browser.document, navigator: browser.navigator,
    Element: browser.Element, HTMLElement: browser.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true,
  };
  const previous = Object.keys(globals).map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)] as const);
  for (const [key, value] of Object.entries(globals)) {
    Object.defineProperty(globalThis, key, { configurable: true, value });
  }
  const originalFetch = globalThis.fetch;
  const request = mock(async () => Response.json({
    ok: true, user: { id: "zero" }, commerce: { enabled: true, balanceVerified: true, balance: 0 },
  }));
  globalThis.fetch = request as unknown as typeof fetch;
  const container = browser.document.createElement("div");
  browser.document.body.appendChild(container);
  const root = createRoot(container as unknown as Element);
  const onSubmit = mock();
  try {
    updateCurrentUser({ id: "zero", name: "Zero", email: "zero@example.test" });
    await act(async () => { root.render(<NewTaskInput onClose={() => {}} onSubmit={onSubmit} />); });
    const dialog = browser.document.querySelector('[role="dialog"]');
    const example = dialog?.querySelector("button[data-slot=chip]");
    expect(example).not.toBeNull();
    await act(async () => { (example as typeof browser.HTMLElement.prototype).click(); });
    const textarea = dialog?.querySelector("textarea");
    expect(textarea?.value.trim()).toBeTruthy();
    const submit = dialog?.querySelector<HTMLButtonElement>("button:disabled");
    expect(submit).toBeTruthy();
    await act(async () => {
      submit?.click();
      textarea?.focus();
      textarea?.dispatchEvent(new browser.KeyboardEvent("keydown", { bubbles: true, key: "Enter" }));
    });
    expect(onSubmit).not.toHaveBeenCalled();
    expect(request).toHaveBeenCalledTimes(1);
  } finally {
    await act(async () => root.unmount());
    updateCurrentUser(null);
    globalThis.fetch = originalFetch;
    await browser.close();
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else Reflect.deleteProperty(globalThis, key);
    }
  }
});
