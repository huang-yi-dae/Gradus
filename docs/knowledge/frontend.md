# 前端与设计系统

[返回 Wiki 首页](./README.md)

## 页面与状态

今日路线左栏只保留叙事、统计与计划色谱，不再内嵌新目标表单及示例；顶栏、命令面板等正常新建入口不变。今日任务行、详情与天梯统一通过 `bloomOf(row)` 读取逐子任务 `bloomLevel`，缺失时显示「层级未标注」，不再回退到任务级共享的 `urgency`。

| 界面 | 代码入口 |
| --- | --- |
| 落地页与最近更新 | [落地页](../../src/app/page.tsx) · [更新列表](../../src/components/landing/whats-new.tsx) |
| App 工作区 | [顶栏导航定义](../../src/components/layout/nav-items.ts) · [各视图分发](../../src/components/home/home-main-area.tsx) · [AI 右栏](../../src/components/home/right-panel.tsx) |
| 今日学习路线 | [固定标题和筛选](../../src/components/home/today-task-list.tsx) · [按日期分组的虚拟任务列表](../../src/components/home/today-route-list.tsx) |
| 任务色谱与历史任务 | [计划总览](../../src/components/home/all-plans-view.tsx) · [可变行高虚拟列表](../../src/components/home/plan-history.tsx)。已完结卡片整体变暗并保留归档入口，归档区卡片同样变暗 |
| 课程审核 | [管理页面](../../src/app/admin/courses/page.tsx)仅管理员可访问。按待审核、已收录、已排除查看，支持审核、撤下和重新评估。[审核列表](../../src/components/admin/course-review-list.tsx) · [候选规则](./course-catalog.md#公共候选池与人工审核) |
| 学习资源库 | 在任务色谱中按标题或网址搜索本人资源，或从[精选课程](../../src/components/home/course-directory.tsx)按主题、语言和难度筛选，核验后加入。[资源条目](../../src/components/home/library-resource.tsx)展示个人推荐等级，可评价、取消评价、重新检查或查找替代资源。失效或待复检的链接不直接打开。[资源库弹层](../../src/components/home/library-modal.tsx) · [请求封装](../../src/lib/api/resources.ts) |
| 打卡与学习偏好 | 首页与计划详情共用[可跳过的提示](../../src/components/home/time-feedback-toast.tsx)，用时和体验独立保存。个人中心的[参考学习记录](../../src/components/user-profile/learning-preferences.tsx)可预览建议、开启或停止参考。详见[统计与授权](./tasks-and-planning.md#参考学习记录)。 |
| 任务详情与弹窗 | [任务组件目录](../../src/components/task/) · [工作区浮层入口](../../src/components/home/home-overlays.tsx) |

新建任务的 AI 对话在用户消息、AI 回复、加载提示和错误气泡出现时自动滚动到底部，失败重试会恢复草稿。AI 规划弹层点「后台运行」或 X 只收起界面，不取消分析；任务尚未落库时也会立即生效，右栏可恢复查看进度。

任务数据进入 store 后，`useHomeFilters` 负责按日期、标签或所选计划派生视图。各视图保留自己的交互状态。任务色谱用可变行高的虚拟列表展示历史卡片，按断点切换列数，并保留仍持有键盘焦点的行。[筛选逻辑](../../src/components/home/use-home-filters.ts) · [虚拟列表](../../src/components/home/plan-history.tsx)

今日学习路线把标题与筛选留在任务滚动区上方。任务行左右内缩，右侧认知层级与每小时工时保持与正文一致的可读字号，不在贴边位置被截断。完成后的用时/体验反馈使用暖纸浅色卡与描边按钮，不使用纯黑底色。任务滚动区覆盖今日、明日、本周和更晚四组，只挂载可见的行和缓冲行。方向键和 AI 面板按子任务 ID 请求定位，屏幕外的行由虚拟列表滚到对应位置后再挂载。[工作区快捷键](../../src/components/home/use-home-hotkeys.ts) · [滚动与弹层状态](../../src/components/home/use-home-overlays.ts)

## 界面语言

中文界面使用中文的按钮、状态、单位和无障碍名称，品牌英文名保留在浏览器标签页。中文模式省略页头或弹窗中的装饰性眉题和副标题，保留表单约束、操作说明和反馈。任务名称、描述、标签和资源数据按原文显示。新建目标弹窗及其中的网址识别提示在两种界面语言下均使用中文。[语言资源](../../src/i18n/locales/zh-CN.json) · [语言选择](../../src/components/i18n/language-switcher.tsx) · [新建目标弹窗](../../src/components/home/new-task-input.tsx)

中文优先：系统语言本身不抢首屏，即使 Chrome 的 `navigator.languages` 以 `en-US` 开头，`detectSystemLocale()` 也返回 `zh-CN`；只有用户显式选过英文才显示英文。落地页只出中文：`src/components/landing/` 的文案按中文硬编码，不再随语言偏好回落到英文；服务端首屏默认语言也是中文，无偏好 cookie 时 `getServerLocale()` 返回 `zh-CN`。App 内部仍保留中英双语（显式偏好）。法务页 `/privacy`、`/terms` 的正文分别在 [隐私条款](../../src/components/legal/privacy-sections.ts) 与 [服务条款](../../src/components/legal/terms-sections.ts)，页脚两个链接直接指向这两个路由，改动额度、付费或数据口径时三处一起核对。

## 设计与验收

通用原语在 `src/components/ui/`，主题语义类来自全局样式，认知层级色谱令牌由 `src/lib/design-tokens.ts` 定义。外观只有两档：[theme-config](../../src/lib/theme-config.ts) 的 `cream` 与 `ink`，分别对应 `globals.css` 的 `:root` 与 `.dark`，`ThemeProvider` 只切换 `<html>` 的 `dark` 类与 `colorScheme`；`data-theme` 分支与 forest / ocean / rose 三套主题已于 2026-12-08 下线，旧存储值经 `normalizeThemeId()` 归一到奶油本色。深色面是同一套时间色谱的暗面对位，`--accent-ink` 在深色换成亮金，`--gantt-done`、`--dark`、`--bd-dark` 都在 `.dark` 里显式覆盖；组件里禁用 `bg-white`（深色会漏出白块），一律用 `bg-card` / `bg-cream-light`。变更视觉样式前从设计文档找组件规范及源稿。浏览器验证入口 `/task/parity-probe` 提供任务详情和弹层的样例，真实用户路径通过 `/app` 验证。新手引导的遮罩高亮孔与朱红聚焦框共用 `getTourSpotlightRect()` 的矩形，确保两者外缘一致。演示收尾引导（[demo-tour](../../src/components/home/demo-tour.tsx)）复用同一套聚光灯、气泡卡与定位算法，步数与末步文案由 [tour-card](../../src/components/home/tour-card.tsx) 的 `totalSteps` / `lastLabel` 参数化；演示相关锚点 id 为 `#demo-fill-adjustment`、`#demo-regen-plan`、`#demo-stop`，第三步落在今日路线的 `#subtask-card-demo-subtask-2`。重排动画与任务详情弹层的层级高于引导，遇到这两者时引导整体让位（动画结束或弹层关闭后回到当前步），避免遮罩压暗规划弹层或任务详情。[设计系统](../design-system/design-system.md) · [令牌](../design-system/tokens.md) · [全局样式](../../src/app/globals.css) · [设计探针](../../src/app/task/parity-probe/page.tsx)

### 字体与首屏

全站不加载网络字体。`--font-sans` 是系统黑体栈（PingFang SC / 微软雅黑 / 思源黑体），`--font-mono` 是系统等宽栈（本机装了 JetBrains Mono 才命中），标题走 `font-chromatic` 的衬线栈。2026-12-09 实测首屏 20 个请求、约 320KB、0 个 woff2：2.1.20 去掉中文字体的 24 片 / 1.29MB，2.1.21 去掉最后一份 40KB 等宽字体。不要再在 [全局样式](../../src/app/globals.css) 或 [根布局](../../src/app/layout.tsx) 引入 `next/font`；字体变动先量首屏再合。

根布局要读会话和语言 cookie，所以首页 HTML 是动态响应（`Cache-Control: private, no-store`），不能交给 CDN 缓存；缓存会把带用户快照的 HTML 发给别人。要做静态化，先把登录态移出服务端 HTML。

### 移动端布局

小屏与平板（<768px）主导航由 [MobileTabBar](../../src/components/layout/mobile-tab-bar.tsx) 承担，顶部导航只保留品牌与账户簇；768px 以上恢复横向主导航，快捷键脚注也在该断点显示。AI 面板在 ≤1024px 时使用悬浮入口和底部抽屉，>1024px 时使用桌面右侧栏。`/app` 主滚动容器与 TodayView 自身滚动区在 `max-lg` 预留 `calc(148px + env(safe-area-inset-bottom))`，悬浮 AI 入口位于底部 Tab 或快捷键脚注上方。

计划库、今日统计等三列数字区使用 `min-w-0`、可换行单位和响应式字号，避免固定左栏中的 `whitespace-nowrap` 溢出。本周色带使用 `min-w-0` 七列流式网格；时间轴有数据时保留 `min-w-[1180px]` 的容器内横向轨道并提示滑动，空态直接渲染全宽提示。命令面板在移动端缩短占位文案、使用紧凑 ESC 标识并压缩输入栏间距。任务详情在 `max-lg` 下将页头改为纵向堆叠，主操作按钮等分整行；总体进度卡改为单列，AI 胶囊在移动端进入正常文档流，`sm` 以上恢复固定浮标。

验证覆盖 320、360、390、414、768、1024、1280、1440px 下的今日、计划、天梯、排期、日历视图，以及新建目标、命令面板和 AI 抽屉。检查 `document.documentElement.scrollWidth`，区分容器内有意横向滚动与页面级溢出。

### UI 替换与残留检查

Gradus 的 UI 替换优先修改设计变量和 `src/components/ui/` 原语，不逐页复制样式。页面采用表在 `scripts/ds-check/ui-adoption-map.json`，运行 `bun run ds:ui` 可检查未登记页面、缺失组件、无 UI 原语页面和 Token 债务。图标直接使用 Lucide，描边由 `gradus/icon-stroke` Lint 规则统一约束为 2。完整契约见 [图标与组件代码地图](../design-system/icons-and-component-map.md)。

### 结业证书与分享海报

分享卡弹层只有一条入口：[use-home-overlays](../../src/components/home/use-home-overlays.ts) 的 `handleGenerateCertificate` 与周报统计，在通关弹窗里点「生成证书」时写入 `ShareData`，由 [share-card-modal](../../src/components/share/share-card-modal.tsx) 渲染。卡片本体拆成 [certificate-card-body](../../src/components/share/certificate-card-body.tsx) 与 [weekly-report-card-body](../../src/components/share/weekly-report-card-body.tsx)，外框与复制/下载逻辑留在弹层里。

卡片固定走浅色纸张，色值来自 [share-card-palette](../../src/components/share/share-card-palette.ts)，底层取 `design-tokens.ts` 的 `STATIC_TOKENS` 与 `BLOOM_CHROMATIC`：导出成图片后不随用户明暗主题变化，六级色块与站内时间色谱一致。弹层外框（标题栏、页签、底栏）用语义类跟随当前主题；2026-12-08 去掉了「典雅象牙 / 黑曜暗金」风格切换，只保留一套纸面。

证书编号由任务 id 与用户 id 派生（`GRD-年份-任务前 6 位-任务后 4 位-用户前 4 位`，见 [certificate/code.ts](../../src/lib/certificate/code.ts)），不新建证书表。反查入口是 `/certificate/<编号>` 页面与 `GET /api/certificates/<编号>`，编号里的三段分别做前缀、后缀、前缀匹配落到 `tasks` 与 `users`，详情见 [queries/certificates.ts](../../src/lib/db/queries/certificates.ts)。反查页公开可读，因此邮箱只展示前两位加域名。注意任务 id 后 4 位是为演示数据里 `1a2b3c4d-…` 这类同头 id 准备的，改编号格式时同步更新 `code.test.ts`。
