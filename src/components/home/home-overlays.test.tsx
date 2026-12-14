import { afterEach, beforeEach, expect, mock, test } from "bun:test";
import { Window } from "happy-dom";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import type { SubtaskWithTask } from "@/lib/api/tasks";
import { Modal } from "@/components/ui/modal";
import { HomeOverlaysStack, type HomeOverlaysProps } from "./home-overlays";
import { useHomeHotkeys } from "./use-home-hotkeys";
import { ONBOARDING_STORAGE_KEY } from "./tour-steps";

const globals = ["window", "document", "localStorage", "navigator", "HTMLElement"] as const;
let browser: Window;
let root: Root;
const noop = () => {};

beforeEach(() => {
  browser = new Window({ url: "https://example.test/app" });
  for (const key of globals) Object.defineProperty(globalThis, key, { configurable: true, value: browser[key] });
  Object.defineProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT", { configurable: true, value: true });
  localStorage.setItem(ONBOARDING_STORAGE_KEY, "true");
  const host = browser.document.createElement("div");
  browser.document.body.appendChild(host);
  root = createRoot(host as unknown as Element);
});

afterEach(async () => {
  await act(async () => root.unmount());
  await browser.close();
  for (const key of [...globals, "IS_REACT_ACT_ENVIRONMENT"]) Reflect.deleteProperty(globalThis, key);
});

test("从新建弹窗提交时分析入口收到选中的标签", async () => {
  const startAnalysis = mock();
  const overlays = { showInput: true, setShowInput: noop, setRitualMinimized: noop } as HomeOverlaysProps["overlays"];
  await act(async () => {
    root.render(<AppRouterContext.Provider value={{ back: noop, forward: noop, refresh: noop, push: noop, replace: noop, prefetch: noop } as NonNullable<React.ContextType<typeof AppRouterContext>>}>
      <HomeOverlaysStack onRevealPanel={noop} overlays={overlays} subtaskActions={{} as HomeOverlaysProps["subtaskActions"]}
        panel={{ entries: [], startAnalysis } as unknown as HomeOverlaysProps["panel"]}
        detailSubtask={null} detailTask={null} subtaskRows={[]} onToggleSubtask={noop} onSwitchView={noop} onViewPlan={noop} />
    </AppRouterContext.Provider>);
  });

  const buttons = () => [...browser.document.querySelectorAll("button")];
  const example = browser.document.querySelector<typeof browser.HTMLElement.prototype>("button[data-slot=chip]");
  expect(Boolean(example)).toBe(true);
  await act(async () => {
    example?.click();
    buttons().find((button) => button.textContent.includes("标签 (可选)"))?.click();
  });
  const preset = buttons().find((button) => button.textContent.trim() === "编程");
  expect(Boolean(preset)).toBe(true);
  await act(async () => { preset?.click(); });
  const textarea = browser.document.querySelector("textarea");
  const goal = textarea?.value;
  expect(Boolean(goal)).toBe(true);
  await act(async () => {
    textarea?.dispatchEvent(new browser.KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
  });
  expect(startAnalysis).toHaveBeenCalledWith(goal, ["编程"]);
});



test("后台运行和关闭在任务尚未落库时也立即隐藏规划弹层", async () => {
  const setRitualMinimized = mock();
  const entry = {
    taskId: "analysis-1",
    taskTitle: "学习 Python",
    rawInput: "学习 Python",
    tags: [],
    stream: { phase: "intent", label: "正在理解目标" },
    task: null,
  } as unknown as HomeOverlaysProps["panel"]["entries"][number];
  const render = async (ritualMinimized: boolean) => {
    const overlays = {
      showInput: false, setShowInput: noop, setRitualMinimized,
      ritualMinimized, setDetailTaskId: noop, setDetailSubtaskId: noop,
      setCommandPaletteOpen: noop, setCongrats: noop, setShareData: noop,
    } as unknown as HomeOverlaysProps["overlays"];
    await act(async () => {
      root.render(<AppRouterContext.Provider value={{ back: noop, forward: noop, refresh: noop, push: noop, replace: noop, prefetch: noop } as NonNullable<React.ContextType<typeof AppRouterContext>>}>
        <HomeOverlaysStack onRevealPanel={noop} overlays={overlays} subtaskActions={{} as HomeOverlaysProps["subtaskActions"]}
          panel={{ entries: [entry] } as unknown as HomeOverlaysProps["panel"]}
          detailSubtask={null} detailTask={null} subtaskRows={[]} onToggleSubtask={noop} onSwitchView={noop} onViewPlan={noop} />
      </AppRouterContext.Provider>);
    });
  };

  await render(false);
  expect(browser.document.body.textContent).toContain("智能规划流程");
  const background = [...browser.document.querySelectorAll("button")].find((button) => button.textContent?.trim() === "后台运行");
  expect(Boolean(background)).toBe(true);
  await act(async () => { background?.click(); });
  expect(setRitualMinimized).toHaveBeenCalledWith(true);

  setRitualMinimized.mockClear();
  await render(false);
  const close = browser.document.querySelector<HTMLButtonElement>('button[aria-label="关闭"]');
  expect(Boolean(close)).toBe(true);
  await act(async () => { close?.click(); });
  expect(setRitualMinimized).toHaveBeenCalledWith(true);

  await render(true);
  expect(browser.document.body.textContent).not.toContain("智能规划流程");
});

test("打开弹窗时空格不会触发背景子任务打卡", async () => {
  const toggle = mock();
  const row = { id: "s", taskId: "t", completed: false } as SubtaskWithTask;
  function Probe({ open }: { open: boolean }) {
    useHomeHotkeys({
      overlays: { activeSubtaskId: "s" } as HomeOverlaysProps["overlays"],
      detailSubtask: null, focusedId: null, setFocusedId: noop,
      displayedFlatRows: [row], subtaskRows: [row], handleToggleSubtask: toggle,
    });
    return <Modal open={open} onClose={noop} />;
  }

  await act(async () => { root.render(<Probe open />); });
  browser.window.dispatchEvent(new browser.KeyboardEvent("keydown", { key: " ", bubbles: true }));
  expect(toggle).not.toHaveBeenCalled();
  await act(async () => { root.render(<Probe open={false} />); });
  browser.window.dispatchEvent(new browser.KeyboardEvent("keydown", { key: " ", bubbles: true }));
  expect(toggle).toHaveBeenCalledWith("t", "s", false);
});
