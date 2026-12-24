"use client";

import { useChinese } from "@/components/i18n/use-chinese";

import { T } from "@/lib/design-tokens";
import { cn } from "@/utils/utils";

interface GradusLogoProps {
  /** 标识总高度（px），默认 26（原型 .brand 的高度） */
  size?: number;
  className?: string;
  /** 是否带「拾级 + GRADUS」字标 */
  showText?: boolean;
  /** 字标类名（字号/颜色由调用方给） */
  textClassName?: string;
  /** 深色底反白：标识下两级改用反白，顶点仍是朱红 */
  onDark?: boolean;
}

/**
 * 拾级 Gradus 品牌标识（浮阶登顶 · Floating Steps）。
 *
 * 三层水平错落攀升的踏步：下阶浅墨、中阶浓墨（深底反白）、顶阶朱红，
 * 呼应「拾级而上」的认知阶梯与甘特时间条语义。
 *
 * 全站只有这一个品牌定义：落地页 nav / 页脚、应用内顶栏、独立路由品牌栏、
 * 达成弹窗与流水线弹层都复用它。
 */
export function GradusLogo({
  size = 22,
  className,
  showText = false,
  textClassName,
  onDark = false,
}: GradusLogoProps) {
  const zh = useChinese();
  const base = onDark ? T.onDark : T.ink;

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
        <rect x="3" y="22.5" width="13" height="4.8" rx="1.2" fill={base} fillOpacity={0.35} />
        <rect x="9.5" y="13.6" width="13" height="4.8" rx="1.2" fill={base} />
        <rect x="16" y="4.7" width="13" height="4.8" rx="1.2" fill={T.error} />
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
