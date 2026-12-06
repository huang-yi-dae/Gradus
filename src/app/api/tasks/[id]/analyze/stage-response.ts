import { ANALYZE_EVENT_CONTENT_TYPE, type AnalyzeStage } from "@/lib/ai/analyze-errors";

type RunAnalysis = (signal: AbortSignal, report: (stage: AnalyzeStage) => void) => Promise<Response>;

export function stageResponse(request: Request, run: RunAnalysis): Promise<Response> | Response {
  if (request.headers.get("accept") !== ANALYZE_EVENT_CONTENT_TYPE) {
    return run(request.signal, () => {});
  }

  const canceled = new AbortController();
  const signal = AbortSignal.any([request.signal, canceled.signal]);
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: object) => {
        if (!canceled.signal.aborted) controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
      };
      try {
        const response = await run(signal, (stage) => send({ type: "stage", stage }));
        send({ type: "result", data: { ...await response.json(), ok: response.ok } });
      } catch (error) {
        console.error("[AutoTask] analysis stream failed", error);
        send({ type: "result", data: { ok: false, error: "分析未能完成，请稍后重试。" } });
      } finally {
        if (!canceled.signal.aborted) controller.close();
      }
    },
    cancel() { canceled.abort(); },
  });
  return new Response(body, { headers: {
    "Content-Type": `${ANALYZE_EVENT_CONTENT_TYPE}; charset=utf-8`,
    "Cache-Control": "no-store, no-transform",
    "X-Accel-Buffering": "no",
  } });
}
