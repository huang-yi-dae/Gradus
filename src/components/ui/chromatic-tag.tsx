"use client";

import { useChinese } from "@/components/i18n/use-chinese";

import { BLOOM_CHROMATIC, BLOOM_CHROMATIC_TEXT, BLOOM_CONFIG } from "@/lib/design-tokens";
import { cn } from "@/utils/utils";

/**
 * 彩色层级标签 —— 「L3 应用」这类认知层级标记。
 *
 * 色块取时间色谱（`BLOOM_CHROMATIC`），与任务详情页、天梯台阶、今日路线色轨
 * 同一套；文字使用 `BLOOM_CHROMATIC_TEXT`，随主题切换并保持可读对比度。
 * 旧实现用统一黄，暖纸底上会读成「上一个品牌的黄白黑」。
 */
export function ChromaticTag({
  level,
  label,
  className,
}: {
  /** 认知层级 1–6，超出范围会被夹到边界 */
  level: number;
  /** 标签文案；不传则自动取「L3 应用」 */
  label?: string;
  className?: string;
}) {
  const zh = useChinese();
  const safe = Math.min(6, Math.max(1, Math.round(level)));
  const color = BLOOM_CHROMATIC[safe];
  const textColor = BLOOM_CHROMATIC_TEXT[safe];
  const text = label ?? `${zh ? `第 ${safe} 阶 ·` : `L${safe}`} ${BLOOM_CONFIG[safe as keyof typeof BLOOM_CONFIG].name}`;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 font-mono text-micro font-bold tracking-[.06em] whitespace-nowrap",
        className,
      )}
      style={{ color: textColor }}
    >
      <span className="size-2 shrink-0" style={{ background: color }} aria-hidden="true" />
      {text}
    </span>
  );
}
