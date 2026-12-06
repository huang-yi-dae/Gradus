import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { AiPipelineSteps } from "./ai-pipeline-steps";
import type { Phase, StreamState } from "./analysis-types";
import { RitualPipeline } from "@/components/task/ritual-pipeline";

const stream = (phase: Phase): StreamState => ({ phase, label: "真实状态", errorMsg: "" });

test("搜索、计划生成和保存均显示对应活动阶段及前序完成态", () => {
  for (const [phase, active] of [["search", 1], ["plan", 2], ["saving", 3]] as const) {
    const html = renderToStaticMarkup(<AiPipelineSteps stream={stream(phase)} />);
    expect([...html.matchAll(/data-stage-state="(\w+)"/g)].map((match) => match[1]))
      .toEqual([0, 1, 2, 3].map((index) => index < active ? "done" : index === active ? "live" : "idle"));
    expect(html).toContain("motion-safe:animate-pulse");
    if (phase !== "saving") expect(html).toContain("motion-safe:after:animate-[fill_1.6s_ease-in-out_infinite]");
    const ritual = renderToStaticMarkup(<RitualPipeline phase={phase} />);
    expect([...ritual.matchAll(/data-stage-state="(\w+)"/g)].map((match) => match[1]))
      .toEqual([0, 1, 2, 3].map((index) => index < active ? "done" : index === active ? "live" : "todo"));
  }
});

test("失败保留已完成节点并把失败阶段标为中断", () => {
  const html = renderToStaticMarkup(<AiPipelineSteps stream={{ ...stream("error"), failedFrom: "search", errorMsg: "失败" }} />);
  expect([...html.matchAll(/data-stage-state="(\w+)"/g)].map((match) => match[1]))
    .toEqual(["done", "failed", "idle", "idle"]);
  expect(html).toContain("资源检索未完成");
  const ritual = renderToStaticMarkup(<RitualPipeline phase="error" failedFrom="search" />);
  expect([...ritual.matchAll(/data-stage-state="(\w+)"/g)].map((match) => match[1]))
    .toEqual(["done", "failed", "todo", "todo"]);
});
