import { cn } from "@/utils/utils";
import { ChromaticTrack } from "./chromatic-track";
import { Mono } from "./eyebrow";

/**
 * 悬浮 AI pill —— 设计说明 §4.5：AI 是产品的「第二主角」，
 * 落地页使用纸底时间色谱，任务详情沿用深底浮标。
 * 定位交给调用方（App 内用 fixed，Hero 内用 absolute）。
 */
export interface AiPillProps extends React.HTMLAttributes<HTMLDivElement> {
  label: string;
  /** 形如「阶段 2/4」 */
  stage?: string;
  tone?: "dark" | "chromatic";
  spinning?: boolean;
  /** 静态小圆点（无动画时的降级） */
  live?: boolean;
}

export function AiPill({
  className,
  label,
  stage,
  tone = "dark",
  spinning = true,
  live = false,
  ...props
}: AiPillProps) {
  const chromatic = tone === "chromatic";

  return (
    <div
      data-slot="ai-pill"
      role="status"
      aria-live="polite"
      className={cn(
        "inline-flex items-center gap-2.5 rounded-pill border px-[18px] py-3 pl-3.5 text-body font-bold",
        chromatic
          ? "relative border-bd-card bg-cream-light text-ink shadow-md"
          : "border-bd-dark bg-band-dark text-on-dark shadow-[0_22px_46px_-18px_rgba(14,13,11,.55)]",
        className
      )}
      {...props}
    >
      {spinning ? (
        <span aria-hidden="true" className={cn(
          "h-3.5 w-3.5 shrink-0 rounded-full border-2 motion-safe:animate-spin [animation-duration:1.1s]",
          chromatic ? "border-error/30 border-t-error" : "border-accent/30 border-t-accent"
        )} />
      ) : live ? (
        <span aria-hidden="true" className={cn(
          "h-[7px] w-[7px] shrink-0 rounded-full motion-safe:animate-pulse",
          chromatic ? "bg-error" : "bg-accent"
        )} />
      ) : null}
      <span>{label}</span>
      {stage ? <Mono className={cn("ml-0.5", chromatic ? "text-error" : "text-accent")}>{stage}</Mono> : null}
      {chromatic ? (
        <ChromaticTrack className="absolute inset-x-4 bottom-1 h-0.5 overflow-hidden rounded-full" />
      ) : null}
    </div>
  );
}
