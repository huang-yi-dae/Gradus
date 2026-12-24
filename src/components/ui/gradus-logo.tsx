"use client";

import { useChinese } from "@/components/i18n/use-chinese";

import { BLOOM_CHROMATIC } from "@/lib/design-tokens";
import { cn } from "@/utils/utils";

interface GradusLogoProps {
  /** 标识总高度（px），默认 26（原型 .brand 的高度） */
  size?: number;
  className?: string;
  /** 是否带「拾级 + GRADUS」字标 */
  showText?: boolean;
  /** 字标类名（字号/颜色由调用方给） */
  textClassName?: string;
  /** 保留接口兼容：三色时间色谱在浅色与深色背景均具备良好辨识度 */
  onDark?: boolean;
}

/**
 * 拾级 Gradus 品牌标识（浮阶登顶 · Floating Steps）。
 *
 * 三层水平错落攀升的踏步，直接取自六色时间色谱（L1 青苔绿 → L3 赭 → L4 朱砂），
 * 在纯白、暖米白与墨黑暗面背景下均保持温润统一。
 */
export function GradusLogo({
  size = 22,
  className,
  showText = false,
  textClassName,
}: GradusLogoProps) {
  const zh = useChinese();

  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 leading-none",
        className,
      )}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        className="shrink-0"
        aria-hidden="true"
      >
        <rect x="3" y="22.5" width="13" height="4.8" rx="1.2" fill={BLOOM_CHROMATIC[1]} />
        <rect x="9.5" y="13.6" width="13" height="4.8" rx="1.2" fill={BLOOM_CHROMATIC[3]} />
        <rect x="16" y="4.7" width="13" height="4.8" rx="1.2" fill={BLOOM_CHROMATIC[4]} />
      </svg>
      {showText ? (
        <span className={cn("flex items-baseline gap-2.5", textClassName)}>
          <b className="font-chromatic text-title-sm font-extrabold tracking-[-.01em]">拾级</b>
          {!zh && (
            <span className="font-mono text-micro font-medium tracking-[.24em] opacity-60">GRADUS</span>
          )}
        </span>
      ) : null}
    </span>
  );
}
