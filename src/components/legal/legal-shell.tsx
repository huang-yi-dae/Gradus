import Link from "next/link";

import { GradusLogo } from "@/components/ui/gradus-logo";
import { Heading } from "@/components/ui/heading";
import { Mono } from "@/components/ui/eyebrow";

export interface LegalShellProps {
  title: string;
  updatedAt: string;
  intro: string;
  children: React.ReactNode;
}

/**
 * 法务页外壳（/privacy、/terms）：
 * 与落地页同一套暖纸底 + 墨字 + 朱红，顶部一条细描边品牌栏，
 * 正文单列 760px，便于长文阅读。
 *
 * body 是 overflow:hidden，故本容器自身充当滚动容器（与 LandingPage 同一条约束）。
 */
export function LegalShell({ title, updatedAt, intro, children }: LegalShellProps) {
  return (
    <div className="h-full min-h-0 flex-1 overflow-y-auto bg-cream [scrollbar-width:thin]">
      <header className="border-b border-bd-card bg-card">
        <div className="mx-auto flex w-[calc(100%_-_44px)] items-center justify-between gap-4 py-3.5 min-[680px]:w-[min(880px,100%_-_80px)]">
          <Link href="/" className="inline-flex min-w-0 items-center gap-[9px]">
            <GradusLogo size={22} />
            <b className="truncate font-chromatic text-title-sm font-extrabold tracking-[-.01em] text-ink">
              拾级
            </b>
          </Link>
          <Link
            href="/"
            className="shrink-0 text-body-sm text-text-3 transition-colors duration-[.16s] hover:text-ink"
          >
            返回首页
          </Link>
        </div>
      </header>

      <main className="mx-auto w-[calc(100%_-_44px)] max-w-[760px] pt-14 pb-24 min-[680px]:w-[min(760px,100%_-_80px)] min-[680px]:pt-20">
        <Mono className="text-text-3">{`最后更新 ${updatedAt}`}</Mono>
        <Heading level={1} spec="page" className="mt-3">
          {title}
        </Heading>
        <p className="mt-4 text-body-lg leading-[27px] text-text-2">{intro}</p>
        <div className="mt-10 flex flex-col gap-9">{children}</div>
      </main>
    </div>
  );
}
