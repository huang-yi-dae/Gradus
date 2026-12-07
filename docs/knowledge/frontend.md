# 前端与设计系统

[返回 Wiki 首页](./README.md)

## 页面与状态

今日路线左栏只保留叙事、统计与计划色谱，不再内嵌新目标表单及示例；顶栏、命令面板等正常新建入口不变。今日任务行、详情与天梯统一通过 `bloomOf(row)` 读取逐子任务 `bloomLevel`，缺失时显示「层级未标注」，不再回退到任务级共享的 `urgency`。

| 界面 | 代码入口 |
| --- | --- |
| 落地页与最近更新 | [落地页](../../src/app/page.tsx) · [更新列表](../../src/components/landing/whats-new.tsx) |
| App 工作区 | [顶栏导航定义](../../src/components/layout/nav-items.ts) · [各视图分发](../../src/components/home/home-main-area.tsx) · [AI 右栏](../../src/components/home/right-panel.tsx) |
| 今日学习路线 | [固定标题和筛选](../../src/components/home/today-task-list.tsx) · [按日期分组的虚拟任务列表](../../src/components/home/today-route-list.tsx) |
| 任务色谱与历史任务 | [计划总览](../../src/components/home/all-plans-view.tsx) · [可变行高虚拟列表](../../src/components/home/plan-history.tsx) |
| 任务详情与弹窗 | [任务组件目录](../../src/components/task/) · [工作区浮层入口](../../src/components/home/home-overlays.tsx) |

任务数据进入 store 后，`useHomeFilters` 负责按日期、标签或所选计划派生视图。各视图保留自己的交互状态。任务色谱用可变行高的虚拟列表展示历史卡片，按断点切换列数，并保留仍持有键盘焦点的行。[筛选逻辑](../../src/components/home/use-home-filters.ts) · [虚拟列表](../../src/components/home/plan-history.tsx)

今日学习路线把标题与筛选留在任务滚动区上方。任务滚动区覆盖今日、明日、本周和更晚四组，只挂载可见的行和缓冲行。方向键和 AI 面板按子任务 ID 请求定位，屏幕外的行由虚拟列表滚到对应位置后再挂载。[工作区快捷键](../../src/components/home/use-home-hotkeys.ts) · [滚动与弹层状态](../../src/components/home/use-home-overlays.ts)

## 界面语言

中文界面使用中文的按钮、状态、单位和无障碍名称，品牌英文名保留在浏览器标签页。中文模式省略页头或弹窗中的装饰性眉题和副标题，保留表单约束、操作说明和反馈。任务名称、描述、标签和资源数据按原文显示。新建目标弹窗及其中的网址识别提示在两种界面语言下均使用中文。[语言资源](../../src/i18n/locales/zh-CN.json) · [语言选择](../../src/components/i18n/language-switcher.tsx) · [新建目标弹窗](../../src/components/home/new-task-input.tsx)

## 设计与验收

通用原语在 `src/components/ui/`，主题语义类来自全局样式，认知层级色谱令牌由 `src/lib/design-tokens.ts` 定义。变更视觉样式前从设计文档找组件规范及源稿。浏览器验证入口 `/task/parity-probe` 提供任务详情和弹层的样例，真实用户路径通过 `/app` 验证。新手引导的遮罩高亮孔与朱红聚焦框共用 `getTourSpotlightRect()` 的矩形，确保两者外缘一致。演示收尾引导（[demo-tour](../../src/components/home/demo-tour.tsx)）复用同一套聚光灯、气泡卡与定位算法，步数与末步文案由 [tour-card](../../src/components/home/tour-card.tsx) 的 `totalSteps` / `lastLabel` 参数化；演示相关锚点 id 为 `#demo-fill-adjustment`、`#demo-regen-plan`、`#demo-stop`，第三步落在今日路线的 `#subtask-card-demo-subtask-2`。重排动画与任务详情弹层的层级高于引导，遇到这两者时引导整体让位（动画结束或弹层关闭后回到当前步），避免遮罩压暗规划弹层或任务详情。[设计系统](../design-system/design-system.md) · [令牌](../design-system/tokens.md) · [全局样式](../../src/app/globals.css) · [设计探针](../../src/app/task/parity-probe/page.tsx)

### UI 替换与残留检查

Gradus 的 UI 替换优先修改设计变量和 `src/components/ui/` 原语，不逐页复制样式。页面采用表在 `scripts/ds-check/ui-adoption-map.json`，运行 `bun run ds:ui` 可检查未登记页面、缺失组件、无 UI 原语页面和 Token 债务。图标直接使用 Lucide，描边由 `gradus/icon-stroke` Lint 规则统一约束为 2。完整契约见 [图标与组件代码地图](../design-system/icons-and-component-map.md)。
