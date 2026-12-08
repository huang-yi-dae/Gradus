"use client";

import { useChinese } from "@/components/i18n/use-chinese";

/**
 * 底部快捷键提示条（<768px 隐藏）：日期 + 共用 <Kbd> 键帽 + 重新观看引导入口。
 */

import { getResolvedLocale } from "@/i18n";
import { chinaToday } from "@/lib/dates";
import { Mono } from "@/components/ui/eyebrow";
import { Kbd } from "./kbd";
import { TourHelpButton } from "./onboarding-tour";

const KEYS: Array<[string, string]> = [
  ["⌘K", "指令菜单"],
  ["N", "新建"],
  ["Space", "标记完成"],
  ["↑↓", "移动光标"],
];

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
        {KEYS.map(([key, label]) => (
          <span key={key} className="flex items-center gap-1.5">
            <Kbd>{zh ? ({ Space: "空格键", N: "字母键", "⌘K": "组合键" }[key] ?? key) : key}</Kbd>
            <Mono className="text-micro text-text-3">{label}</Mono>
          </span>
        ))}
      </div>
    </footer>
  );
}
