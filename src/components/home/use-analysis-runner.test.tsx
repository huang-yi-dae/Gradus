import { expect, mock, setSystemTime, test } from "bun:test";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { Window } from "happy-dom";
import { updateCurrentUser } from "@/lib/auth/user-provider";
import { useAnalysisPanel } from "./use-analysis-panel";

test("超时显示真实失败阶段，用户重试复用原任务 ID", async () => {
  const browser = new Window({ url: "https://example.test/app" });
  Object.defineProperty(globalThis, "window", { configurable: true, value: browser });
  Object.defineProperty(globalThis, "document", { configurable: true, value: browser.document });
  Object.defineProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT", { configurable: true, value: true });
  const root = createRoot(browser.document.createElement("div") as unknown as Element);
  const originalFetch = globalThis.fetch;
  const waiting: Array<(response: Response) => void> = [];
  const created: string[] = [];
  const analyzed: string[] = [];
  const id = "task-a";
  const goal = "学习 Python";
  const task = { id, title: goal, rawInput: goal, subtasks: [{ id: "step-a" }] };
  globalThis.fetch = mock(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (url === "/api/tasks") {
      created.push(String(init?.body));
      return Response.json(task);
    }
    if (url.endsWith("/analyze")) {
      analyzed.push(url);
      return new Promise<Response>((response) => { waiting.push(response); });
    }
    if (url === `/api/tasks/${id}`) return Response.json(task);
    return Response.json({ ok: false });
  }) as unknown as typeof fetch;
  let panel: ReturnType<typeof useAnalysisPanel> | undefined;
  function Probe() {
    panel = useAnalysisPanel();
    return null;
  }

  try {
    updateCurrentUser({ id: "user-a", name: "A", email: "a@example.test" });
    await act(async () => { root.render(<Probe />); });
    await act(async () => { void panel?.startAnalysis(goal, ["编程"]); });
    expect(panel?.entries[0].stream.phase).toBe("running");
    setSystemTime(new Date(Date.now() + 60_000));
    expect(panel?.entries[0].stream.phase).toBe("running");
    expect(panel?.entries[0].stream.label).toContain("耗时取决于模型");

    await act(async () => {
      waiting[0](Response.json({ error: "模型响应超时", code: "AI_TIMEOUT",
        stage: "validate", retryable: true }, { status: 504 }));
    });
    expect(panel?.entries[0].stream).toMatchObject({ phase: "error", failedFrom: "validate", retryable: true });
    expect(panel?.entries[0].rawInput).toBe(goal);
    await act(async () => { panel?.regenAnalysis(id, ""); });
    let events!: ReadableStreamDefaultController<Uint8Array>;
    const body = new ReadableStream<Uint8Array>({ start(controller) { events = controller; } });
    const encoder = new TextEncoder();
    await act(async () => {
      waiting[1](new Response(body, { headers: { "content-type": "application/x-ndjson" } }));
      events.enqueue(encoder.encode('{"type":"stage","stage":"intent"}\n{"type":"stage","stage":"sea'));
    });
    expect(panel?.entries[0].stream.phase).toBe("intent");
    await act(async () => { events.enqueue(encoder.encode('rch"}\n')); });
    expect(panel?.entries[0].stream.phase).toBe("search");
    for (const stage of ["plan", "validate", "revise", "saving"]) {
      await act(async () => { events.enqueue(encoder.encode(JSON.stringify({ type: "stage", stage }) + "\n")); });
      expect(panel?.entries[0].stream.phase).toBe(stage);
    }
    await act(async () => {
      events.enqueue(encoder.encode(JSON.stringify({ type: "result", data: { ok: true, result: { taskName: goal } } }) + "\n"));
      events.close();
    });

    expect(created.map((body) => JSON.parse(body))).toEqual([{ title: goal, tags: ["编程"] }]);
    expect(analyzed).toEqual([`/api/tasks/${id}/analyze`, `/api/tasks/${id}/analyze`]);
    expect(panel?.entries[0]).toMatchObject({ taskId: id, rawInput: goal, stream: { phase: "done" } });
  } finally {
    setSystemTime();
    await act(async () => root.unmount());
    updateCurrentUser(null);
    globalThis.fetch = originalFetch;
    await browser.close();
    for (const key of ["window", "document", "IS_REACT_ACT_ENVIRONMENT"]) Reflect.deleteProperty(globalThis, key);
  }
});
