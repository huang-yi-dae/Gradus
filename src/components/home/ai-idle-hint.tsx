"use client";

import { PIPELINE_STAGES } from "./analysis-pipeline";

/**
 * AI 面板空态说明（时间色谱右栏 · 暖纸底；不展示任何编造指标）。
 */

export function AiIdleHint() {
  return (
    <div>
      <p className="text-body leading-[20px] text-text-2">
        输入学习目标，即可生成任务排期和推荐学习资源。
      </p>
      <p className="mt-2.5 border-t border-bd-card pt-2.5 text-body-sm text-text-3">
        {PIPELINE_STAGES.map((stage) => stage.label).join(" → ")}
      </p>
    </div>
  );
}
