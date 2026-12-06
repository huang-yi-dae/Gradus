"use client";

/**
 * 资源可信度标注（§4.4：真实检索链路才有「已校验」；搜索入口如实标注）。
 * 数据来源：resolveResources + validateResources 写入 resources JSON 的字段。
 *
 * 形态取 §3 屏二 `.res__m i`：等宽 9.5px / 700 / .05em / 4px 圆角小牌，
 * 暖纸底三态：失效 = 朱红半透明、已校验 = 点缀黄（深金墨字）、其余 = 暖灰。
 */

import { resourceAvailability } from "@/lib/resources/resource-availability";
import { cn } from "@/utils/utils";
import type { Resource } from "./use-analysis-panel";

export function AiTrustTag({ res }: { res: Resource }) {
  const { dead, ended, open, label } = resourceAvailability(res);
  const title = ended && res.status_evidence ? `链接可打开，但内容已不可学习：${res.status_evidence}` : undefined;
  return (
    <span
      title={title}
      className={cn(
        "rounded-chip-sm px-1.5 py-0.5 font-mono text-2xs leading-[1.4] font-bold tracking-[.05em] whitespace-nowrap",
        (dead || ended) && "bg-error-soft text-error",
        !dead && !ended && open && "bg-accent-soft text-accent-ink",
        !dead && !ended && !open && "bg-bd-card text-text-2",
      )}
    >
      {label}
    </span>
  );
}
