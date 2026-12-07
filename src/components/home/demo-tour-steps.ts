import { ClipboardCheck, Eye, NotebookPen, RotateCcw } from "lucide-react";

import type { TourStep } from "./tour-steps";

/**
 * 演示收尾引导：演示计划生成后接着走的四步（采纳建议 → 按意见重排 → 看任务详情 → 结束演示）。
 * 锚点 id 由演示相关组件约定：#demo-fill-adjustment / #demo-regen-plan / #demo-stop，
 * 第三步落在今日路线的演示子任务卡（#subtask-card-{id}）。
 */
export const DEMO_TOUR_STEPS: TourStep[] = [
  {
    targetSelector: "#demo-fill-adjustment",
    title: "第一步：采纳这条修订建议",
    subtitle: "把建议写进调整框",
    descriptionZh: "面板里有一条修订建议：日均深度工时高于可持续阈值。点「填入调整意见」，它会写进下方的调整框。",
    description:
      "The plan carries one review hint: daily deep-work hours are above the sustainable threshold. Click “fill in the adjustment” and the suggestion is written into the adjustment box below.",
    badge: "演示 1 / 4 采纳建议",
    icon: NotebookPen,
    preferredPlacement: "left",
  },
  {
    targetSelector: "#demo-regen-plan",
    title: "第二步：按意见重排这份计划",
    subtitle: "演示重排不调用 AI",
    descriptionZh: "点「按意见重排」。演示会在本地重排示例计划：把每日工时压到 4 小时以内并拉长排期，不调用 AI、不消耗次数。",
    description:
      "Click “re-plan by this advice”. The demo re-plans the sample plan locally: daily hours are capped at 4 and the schedule is stretched. No AI call, no quota used.",
    badge: "演示 2 / 4 按意见重排",
    icon: RotateCcw,
    preferredPlacement: "left",
  },
  {
    targetSelector: "#subtask-card-demo-subtask-2",
    fallbackSelector: "#today-task-area",
    title: "第三步：点开一个子任务看详情",
    subtitle: "层级、工期、资源与快捷操作",
    descriptionZh: "回到今日路线，点开「写出第一个命令行小工具」，查看认知层级、工期、推荐资源与顺延 / 跳过等快捷操作。",
    description:
      "Back in Today, open “write your first command-line tool” to see the Bloom level, duration, recommended resources and quick actions such as postpone or skip.",
    badge: "演示 3 / 4 查看任务详情",
    icon: Eye,
    preferredPlacement: "right",
  },
  {
    targetSelector: "#demo-stop",
    title: "第四步：结束演示，清除示例数据",
    subtitle: "演示到这里就截止了",
    descriptionZh: "演示到此结束。点「结束演示并清除示例数据」，内置示例计划会从今日路线里移除；你的账号和真实数据不受影响。",
    description:
      "That is the end of the demo. Click “end demo and clear sample data” to remove the built-in sample plan. Your account and real data are untouched.",
    badge: "演示 4 / 4 结束演示",
    icon: ClipboardCheck,
    preferredPlacement: "left",
  },
];

export const DEMO_TOUR_STEP_COUNT = DEMO_TOUR_STEPS.length;
