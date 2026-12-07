import { expect, mock, test } from "bun:test";
import { Window } from "happy-dom";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { I18nextProvider } from "react-i18next";
import i18n from "@/i18n";
import { updateCurrentUser } from "@/lib/auth/user-provider";
import { NewTaskInput } from "./new-task-input";

test.each([
  ["脚本编程入门", "从零学习脚本编程，能编写简单程序"],
  ["高考数学", "高考数学冲刺，重点突破导数与概率"],
  ["英语口语", "提升英语口语，能流利做5分钟自我介绍"],
  ["前端开发实战", "掌握前端状态管理，能独立开发待办清单"],
])("英文界面的新建弹窗使用中文，示例「%s」可填入且零额度时无法提交", async (label, value) => {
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
    const english = i18n.cloneInstance({ lng: "en-US" });
    await act(async () => {
      root.render(
        <I18nextProvider i18n={english}>
          <NewTaskInput onClose={() => {}} onSubmit={onSubmit} />
        </I18nextProvider>
      );
    });
    const dialog = browser.document.querySelector('[role="dialog"]');
    expect(dialog?.querySelector("h3")?.parentElement?.textContent).toBe("新建学习任务");
    expect(dialog?.getAttribute("lang")).toBe("zh-CN");
    // 「AI」是中文界面里正常使用的缩写，先剔除再校验没有英文文案漏出
    expect(dialog?.textContent?.replace(/AI/g, "")).not.toMatch(/[A-Za-z]/);
    expect(dialog?.textContent).toContain("按回车键开始分析");
    expect(dialog?.textContent).toContain("购买资源包");
    expect(dialog?.querySelector("textarea")?.placeholder).toContain("你想学什么");
    const example = Array.from(dialog?.querySelectorAll("button[data-slot=chip]") ?? [])
      .find((button) => button.textContent === label);
    const expand = Array.from(dialog?.querySelectorAll("button") ?? [])
      .find((button) => button.textContent?.includes("展开"));
    await act(async () => { expand?.click(); });
    expect(dialog?.textContent).toContain("点击预设快速打标，或输入自定义标签");
    await act(async () => { example?.click(); });
    const textarea = dialog?.querySelector("textarea");
    expect(textarea?.value).toBe(value);
    const submit = dialog?.querySelector<HTMLButtonElement>("button:disabled");
    expect(submit?.title).toBe("规划次数已用完，可购买资源包或等待每日重置");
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

test("演示模式预填目标、绕过额度且提交内置演示标记", async () => {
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
  const request = mock(async () => Response.json({}));
  globalThis.fetch = request as unknown as typeof fetch;
  const container = browser.document.createElement("div");
  browser.document.body.appendChild(container);
  const root = createRoot(container as unknown as Element);
  const onSubmit = mock();
  try {
    updateCurrentUser(null);
    await act(async () => {
      root.render(
        <I18nextProvider i18n={i18n}>
          <NewTaskInput
            onClose={() => {}}
            onSubmit={onSubmit}
            initialGoal="从零学习脚本编程，能编写简单程序"
            demo
          />
        </I18nextProvider>,
      );
    });
    const dialog = browser.document.querySelector('[role="dialog"]');
    const textarea = dialog?.querySelector("textarea");
    expect(textarea?.value).toBe("从零学习脚本编程，能编写简单程序");
    expect(textarea?.readOnly).toBe(true);
    expect(dialog?.textContent).toContain("不调用 AI 或搜索");
    const submit = Array.from(dialog?.querySelectorAll("button") ?? [])
      .find((button) => button.textContent?.includes("开始演示"));
    expect(submit?.disabled).toBe(false);
    await act(async () => { submit?.click(); });
    expect(onSubmit).toHaveBeenCalledWith("从零学习脚本编程，能编写简单程序", [], true);
    expect(request).not.toHaveBeenCalled();
  } finally {
    await act(async () => root.unmount());
    globalThis.fetch = originalFetch;
    await browser.close();
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else Reflect.deleteProperty(globalThis, key);
    }
  }
});
