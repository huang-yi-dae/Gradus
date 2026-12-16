"use client";

import { useChinese } from "@/components/i18n/use-chinese";

/**
 * 底部状态条（<768px 隐藏）：日期 + 重新观看引导入口。
 */

import { getResolvedLocale } from "@/i18n";
import { chinaToday } from "@/lib/dates";
import { Mono } from "@/components/ui/eyebrow";
import { TourHelpButton } from "./onboarding-tour";

export function KbdFooter() {
  const zh = useChinese();
  const todayStr = chinaToday().toLocaleDateString(zh ? "zh-CN" : getResolvedLocale(), {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <footer className="hidden shrink-0 items-center justify-between gap-4 border-t border-bd-card bg-card px-5 py-[7px] md:flex">
      <Mono className="text-text-3">{todayStr}</Mono>
      <div className="flex items-center gap-3.5">
        <TourHelpButton />
      </div>
    </footer>
  );
}
