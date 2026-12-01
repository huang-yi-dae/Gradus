import { expect, mock, test } from "bun:test";
import { Window } from "happy-dom";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { setApiFetchTransport } from "@/lib/api/result";
import { updateCurrentUser } from "@/lib/auth/user-provider";
import { UserInstructionForm } from "./user-instruction-form";

test("清空后保存失败会保留编辑内容，并可重试", async () => {
  const browser = new Window({ url: "https://local.test/app" });
  const globals = ["window", "document", "HTMLElement"] as const;
  for (const key of globals) Object.defineProperty(globalThis, key, { configurable: true, value: browser[key] });
  Object.defineProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT", { configurable: true, value: true });
  const host = browser.document.createElement("div");
  browser.document.body.appendChild(host);
  const root = createRoot(host as unknown as Element);
  let attempts = 0;
  const request = mock(async (_input: RequestInfo | URL, init?: RequestInit) => {
    if (init?.method !== "PATCH") return Response.json({ instruction: "偏好官方文档", updatedAt: "2026-12-02T00:00:00Z" });
    attempts += 1;
    expect(JSON.parse(String(init.body))).toEqual({ instruction: "" });
    return attempts === 1 ? Response.json({ error: "offline" }, { status: 503 })
      : Response.json({ instruction: "", updatedAt: "2026-12-02T00:01:00Z" });
  });
  setApiFetchTransport(request);
  try {
    updateCurrentUser({ id: "a", name: "A", email: "a@local.test" });
    await act(async () => { root.render(<UserInstructionForm key="a" userId="a" />); });
    const textarea = browser.document.querySelector("textarea");
    expect(textarea?.value).toBe("偏好官方文档");
    await act(async () => {
      [...browser.document.querySelectorAll("button")].find((button) => button.textContent.includes("清空编辑区"))?.click();
    });
    const submit = browser.document.querySelector("button[type=submit]");
    await act(async () => { submit?.click(); });
    expect(textarea?.value).toBe("");
    expect(browser.document.querySelector("[role=alert]")?.textContent).toContain("保存失败");
    await act(async () => { submit?.click(); });
    expect(attempts).toBe(2);
    expect(browser.document.querySelector("[role=status]")?.textContent).toContain("已清空");
  } finally {
    await act(async () => root.unmount());
    setApiFetchTransport(null);
    updateCurrentUser(null);
    await browser.close();
    for (const key of [...globals, "IS_REACT_ACT_ENVIRONMENT"]) Reflect.deleteProperty(globalThis, key);
  }
});
