import { expect, test } from "bun:test";
import { Window } from "happy-dom";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { setApiFetchTransport } from "@/lib/api/result";
import { updateCurrentUser } from "@/lib/auth/user-provider";
import { learningSummary } from "@/lib/learning-preferences";
import { LearningPreferences } from "./learning-preferences";

test("展开时才读取建议，失败不显示已开启，切换账号隐藏旧建议", async () => {
  const browser = new Window({ url: "https://local.test/app" });
  const globals = ["window", "document", "HTMLElement"] as const;
  for (const key of globals) Object.defineProperty(globalThis, key, { configurable: true, value: browser[key] });
  Object.defineProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT", { configurable: true, value: true });
  const host = browser.document.createElement("div");
  browser.document.body.appendChild(host);
  const root = createRoot(host as unknown as Element);
  const attempts: boolean[] = [];
  let reads = 0;
  setApiFetchTransport(async (_input, init) => {
    if (init?.method !== "PATCH") {
      reads++;
      return Response.json({ enabled: false, hints: ["建议独立练习"], summary: learningSummary([]) });
    }
    const { enabled } = JSON.parse(String(init.body));
    attempts.push(enabled);
    return attempts.length === 1 ? Response.json({ error: "offline" }, { status: 503 }) : Response.json({ enabled });
  });
  const click = async (label: string) => {
    const button = [...host.querySelectorAll("button")].find((item) => item.textContent === label);
    expect(button).toBeDefined();
    await act(async () => { button?.click(); });
  };
  try {
    updateCurrentUser({ id: "a", name: "A", email: "a@local.test" });
    await act(async () => { root.render(<LearningPreferences userId="a" initiallyEnabled={false} />); });
    expect(reads).toBe(0);
    expect(host.textContent).not.toContain("开启参考");
    await click("查看记录与建议");
    expect(reads).toBe(1);
    expect(attempts).toEqual([]);
    expect(host.textContent).toContain("建议独立练习");
    await click("开启参考");
    expect(host.textContent).toContain("未开启");
    expect(host.textContent).toContain("设置未保存");
    await click("开启参考");
    expect(host.textContent).toContain("已开启");
    await click("停止参考");
    expect(attempts).toEqual([true, true, false]);
    expect(host.textContent).toContain("未开启");
    await act(async () => updateCurrentUser({ id: "b", name: "B", email: "b@local.test" }));
    expect(host.textContent).not.toContain("建议独立练习");
  } finally {
    await act(async () => root.unmount());
    setApiFetchTransport(null);
    updateCurrentUser(null);
    await browser.close();
    for (const key of [...globals, "IS_REACT_ACT_ENVIRONMENT"]) Reflect.deleteProperty(globalThis, key);
  }
});
