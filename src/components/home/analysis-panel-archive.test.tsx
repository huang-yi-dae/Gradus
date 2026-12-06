import { expect, mock, test } from "bun:test";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { Window } from "happy-dom";
import { loadTasks, resetTasks } from "@/features/tasks/store";
import type { TaskWithSubtasks } from "@/lib/api/tasks";
import { updateCurrentUser } from "@/lib/auth/user-provider";
import { RightPanel } from "./right-panel";
import { useAnalysisPanel } from "./use-analysis-panel";
import { usePlanArchive } from "./use-plan-archive";

function plan(id: string, archivedAt: Date | null = null): TaskWithSubtasks {
  return {
    id, title: `Plan ${id}`, status: "done", archivedAt, createdAt: new Date(), totalDays: 1,
    subtasks: [{ id: `step-${id}`, taskId: id, title: `Step ${id}`, completed: true, durationDays: 1, deepWorkHours: 5 }],
  } as TaskWithSubtasks;
}

for (const width of [1440, 390]) {
  test(`archive clears selection and blocks reordering until restore (${width}px)`, async () => {
    const browser = new Window({ url: "https://example.test/app" });
    browser.happyDOM.setViewport({ width, height: 844 });
    const globals = ["window", "document", "HTMLElement"] as const;
    for (const key of globals) Object.defineProperty(globalThis, key, { configurable: true, value: browser[key] });
    Object.defineProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT", { configurable: true, value: true });
    const container = browser.document.body.appendChild(browser.document.createElement("div"));
    const root = createRoot(container as unknown as Element);
    const originalFetch = globalThis.fetch;
    const analyzed: string[] = [];
    const archiveResponses: Array<(response: Response) => void> = [];
    globalThis.fetch = mock(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/archive")) return new Promise<Response>((resolve) => { archiveResponses.push(resolve); });
      if (url.endsWith("/analyze")) analyzed.push(url);
      return Response.json({ error: "test response" }, { status: 422 });
    }) as unknown as typeof fetch;

    let panel!: ReturnType<typeof useAnalysisPanel>;
    let archive!: ReturnType<typeof usePlanArchive>;
    const noop = () => {};
    function Probe() {
      panel = useAnalysisPanel();
      archive = usePlanArchive(noop);
      return <RightPanel {...panel} onToggleSubtask={noop} />;
    }
    const doc = browser.document;
    const button = (label: string) => [...doc.querySelectorAll("button")].find((node) => node.textContent?.trim() === label);
    const adjustment = () => doc.querySelector<HTMLTextAreaElement>('textarea[aria-label="调整意见"]');
    const tasks = [plan("fallback"), plan("selected"), plan("already archived", new Date())];

    try {
      updateCurrentUser({ id: "archive-user", name: "Test", email: "archive@example.test" });
      await act(async () => { root.render(<Probe />); });
      await act(async () => { loadTasks(tasks); panel.hydrateFromDB(tasks); });
      if (width < 640) await act(async () => { doc.querySelector("button[aria-expanded]")?.click(); });
      await act(async () => { button("Plan selected")?.click(); });
      expect(panel.focusedId).toBe("selected");
      expect(doc.body.textContent).toContain("Step selected");
      expect(button("Plan already archived")).toBeUndefined();
      await act(async () => { button("填入调整意见")?.click(); });
      expect(adjustment()?.value).toContain("降低整体强度");

      const staleRegen = panel.regenAnalysis;
      await act(async () => {
        void archive.handleArchive("selected", true);
        void staleRegen("selected", "Add practice");
      });
      expect(doc.body.textContent).not.toContain("Step selected");
      expect(doc.body.textContent).not.toContain("Plan selected");
      expect(doc.body.textContent).not.toContain("Plan already archived");
      expect(doc.body.textContent).toContain("Step fallback");
      expect(panel.focusedId).toBeNull();
      expect(adjustment()?.value).toBe("");
      expect(analyzed).toEqual([]);
      await act(async () => { void panel.regenAnalysis("already archived", "Add practice"); });
      expect(analyzed).toEqual([]);

      await act(async () => { archiveResponses[0](Response.json({ archivedAt: new Date() })); });
      await act(async () => {
        void archive.handleArchive("selected", false);
        void staleRegen("selected", "Add practice");
      });
      expect(button("Plan selected")).toBeUndefined();
      expect(analyzed).toEqual([]);
      await act(async () => { archiveResponses[1](Response.json({ archivedAt: null })); });
      expect(panel.focusedId).toBeNull();
      await act(async () => { button("Plan selected")?.click(); });
      expect(doc.body.textContent).toContain("Step selected");
      await act(async () => { button("按意见重排")?.click(); });
      expect(analyzed).toEqual(["/api/tasks/selected/analyze"]);
    } finally {
      await act(async () => root.unmount());
      resetTasks();
      updateCurrentUser(null);
      globalThis.fetch = originalFetch;
      await browser.close();
      for (const key of [...globals, "IS_REACT_ACT_ENVIRONMENT"]) Reflect.deleteProperty(globalThis, key);
    }
  });
}
