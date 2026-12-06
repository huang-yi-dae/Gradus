"use client";

import { useChinese } from "@/components/i18n/use-chinese";

/**
 * 等级徽章（成长体系 Lv. 进度条）。
 * 从 achievement-panel.tsx 拆出：一个文件只导出一个组件（AGENTS.md §13）。
 */

import { useTranslation } from "react-i18next";
import { BookOpen, Crown, Medal, Rocket, Sprout, Star, TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Mono } from "@/components/ui/eyebrow";
import { bloomChromatic } from "@/lib/design-tokens";
import { getLevel, getNextLevel, getLevelProgress, LEVELS } from "@/lib/growth";
import { useUserStats } from "./use-user-stats";

/**
 * growth.ts 的 level 不再自带 emoji，品牌规范要求界面不出现 emoji，
 * 等级叙事按门槛映射到线性图标（徽章与里程碑弹窗共用）。
 */
export const LEVEL_ICONS: Array<{ threshold: number; Icon: typeof Sprout }> = [
  { threshold: 80, Icon: Crown },
  { threshold: 40, Icon: Medal },
  { threshold: 20, Icon: Star },
  { threshold: 10, Icon: Rocket },
  { threshold: 5, Icon: BookOpen },
  { threshold: 0, Icon: Sprout },
];

export function LevelBadge() {
  const zh = useChinese();
  const { t } = useTranslation();
  // Phase 3：订阅模块级 stats store，与统计卡行共享同一份数据，不再各自 fetch
  const stats = useUserStats();

  if (!stats) return null;

  const level = getLevel(stats.totalCompleted);
  const next = getNextLevel(stats.totalCompleted);
  const prog = getLevelProgress(stats.totalCompleted);
  const color = bloomChromatic(LEVELS.indexOf(level) + 1);
  const Icon =
    LEVEL_ICONS.find((x) => level.threshold >= x.threshold)?.Icon ?? TrendingUp;

  return (
    <Badge state="plan" className="gap-2">
      <Icon size={14} aria-hidden="true" style={{ color }} />
      <span>{zh ? level.name : `Lv.${level.name}`}</span>
      <span aria-hidden="true" className="h-1 w-14 overflow-hidden rounded-full bg-bd-card">
        <span
          className="block h-full rounded-full motion-safe:transition-[width] motion-safe:duration-500"
          style={{ width: `${Math.round(prog.pct * 100)}%`, background: color }}
        />
      </span>
      <Mono className="whitespace-nowrap text-2xs text-text-3">
        {next
          ? t("achievement.toNextLevel", { count: prog.need - prog.done, name: next.name })
          : t("achievement.maxLevel")}
      </Mono>
    </Badge>
  );
}
