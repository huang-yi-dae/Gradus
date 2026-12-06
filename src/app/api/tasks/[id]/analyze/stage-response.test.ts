import { expect, test } from "bun:test";
import { ANALYZE_EVENT_CONTENT_TYPE } from "@/lib/ai/analyze-errors";
import { stageResponse } from "./stage-response";

const request = (signal?: AbortSignal) => new Request("https://local.test/analyze", {
  method: "POST", signal, headers: { accept: ANALYZE_EVENT_CONTENT_TYPE },
});

test("服务端按真实边界推送阶段，并保留同一响应中的失败元数据", async () => {
  const response = await stageResponse(request(), async (_signal, report) => {
    for (const stage of ["intent", "search", "plan", "validate", "revise", "saving"] as const) report(stage);
    return Response.json({ error: "保存失败", stage: "saving", code: "SAVE_FAILED", retryable: true }, { status: 500 });
  });
  expect(response.headers.get("content-type")).toContain(ANALYZE_EVENT_CONTENT_TYPE);
  const events = (await response.text()).trim().split("\n").map((line) => JSON.parse(line));
  expect(events).toEqual([
    ...(["intent", "search", "plan", "validate", "revise", "saving"] as const).map((stage) => ({ type: "stage", stage })),
    { type: "result", data: { ok: false, error: "保存失败", stage: "saving", code: "SAVE_FAILED", retryable: true } },
  ]);
});

test("普通 JSON 客户端保持旧响应契约", async () => {
  const payload = { ok: true, result: { taskName: "目标" } };
  const response = await stageResponse(new Request("https://local.test/analyze"), async () => Response.json(payload));
  expect(response.headers.get("content-type")).toContain("application/json");
  expect(await response.json()).toEqual(payload);
});

test("取消会中断规划而不是留下无终点的进行中状态", async () => {
  const controller = new AbortController();
  let observedSignal: AbortSignal | undefined;
  const response = await stageResponse(request(controller.signal), async (signal) => {
    observedSignal = signal;
    return new Promise<Response>(() => {});
  });
  controller.abort();
  expect(observedSignal?.aborted).toBe(true);
  await response.body?.cancel();
});
