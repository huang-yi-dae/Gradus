"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useChinese } from "@/components/i18n/use-chinese";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { GradusLogo } from "@/components/ui/gradus-logo";
import { Mono } from "@/components/ui/eyebrow";

interface BrandPageShellProps {
  /** 内容最大宽度：屏二比其他独立页更宽（主列 + 380px 详情面板） */
  maxWidth?: number;
  /** 品牌栏右端入口文案 */
  railLabel?: string;
  /** 角标若带链接（如学习计划库入口），在此给出目标路由 */
  railHref?: string;
  children: React.ReactNode;
}

/**
 * 独立路由（/task/[id] 等）共用的品牌外壳：
 * 与应用内 TopNav 保持同一套「暖纸书卷 + 时间色谱」外壳：
 * bg-cream 底色 + border-bd-check 细底线 + 衬线字标 + 明暗主题切换。
 */
export function BrandPageShell({
  maxWidth = 1240,
  railLabel = "TASK DETAIL",
  railHref,
  children,
}: BrandPageShellProps) {
  const zh = useChinese();
  const label = zh && railLabel === "TASK DETAIL" ? "任务详情" : railLabel;

  return (
    <div
      data-slot="page-canvas"
      className="min-h-screen bg-cream pb-[var(--safe-bottom)] pt-[var(--safe-top)] text-ink"
    >
      <header className="sticky top-0 z-30 flex h-[60px] items-center justify-between gap-4 border-b border-bd-check bg-cream/95 px-4 backdrop-blur-xs md:h-[76px] md:px-6 lg:px-10">
        <Link
          href="/app"
          title="返回今日面板"
          className="inline-flex min-w-0 items-center gap-2 transition-opacity hover:opacity-85 sm:gap-2.5"
        >
          <GradusLogo size={26} />
          <span className="truncate font-chromatic text-title-sm font-extrabold tracking-[-.01em] text-ink lg:text-title-lg">
            拾级 · 时间色谱
          </span>
        </Link>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          {railHref ? (
            <Link
              href={railHref}
              className="inline-flex items-center gap-1 rounded-icon border border-bd-card bg-cream-light px-3 py-1.5 text-body-sm font-medium text-text-2 transition-colors hover:border-ink hover:text-ink"
            >
              <span>{label}</span>
              <ArrowUpRight size={14} strokeWidth={2} aria-hidden="true" />
            </Link>
          ) : (
            <Mono className="whitespace-nowrap text-text-3">{label}</Mono>
          )}
          <ThemeToggle className="size-8 rounded-icon sm:size-9" />
        </div>
      </header>

      <main
        className="mx-auto pb-10 pt-5 sm:pt-6"
        style={{ width: `min(100% - 32px, ${maxWidth}px)` }}
      >
        {children}
      </main>
    </div>
  );
}
