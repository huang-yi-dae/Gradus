# Gradus 现有 UI 与设计系统审计报告

> **状态**：`draft`（只记录、不修复） · **日期**：2026-12-15 · **审计分支**：`doc/design-md`（基线提交 `1b197c1`）
>
> **标注说明**：
> - `observed`：在当前仓库代码、样式或只读脚本输出中直接观察到的事实
> - `inferred`：基于多处代码与历史文档交叉推断出的模式或意图（需人工确认）
> - `proposed`：面向后续统一与重构的建议，不代表当前已实施
> - `omitted`：本次静态审计未覆盖或无法从代码直接确认的页面、状态与参数

---

## 1. 审计范围与方法

- **手动通读（`observed`）**：
  - 令牌真源：`src/app/globals.css`、`src/lib/design-tokens.ts`
  - 全部 17 个 UI 原语文件：`src/components/ui/`（`button`、`card`、`input`、`modal`、`confirm-dialog`、`badge`、`chip`、`check-box`、`stat`、`heading`、`eyebrow`、`icon-button`、`ai-pill`、`gradus-logo`、`chromatic-track`、`chromatic-tag`、`sonner`）
  - 布局与核心壳层：`src/app/page.tsx`、`src/app/app/page.tsx`、`src/components/layout/`（`main-layout`、`top-nav`、`mobile-tab-bar`）、`src/components/landing/`（`hero`、`band`、`band-wrap`）、`src/components/home/`（`today-view`、`right-panel`）
  - 既有文档：`docs/design-system/design-system.md`、`tokens.md`、`rules.md`、`docs/knowledge/frontend.md`
- **只读静态检查（`observed`）**：执行仓库既有 `bun run ds:tokens`、`ds:imports`、`ds:vars`、`ds:ui`、`audit:colors`。
- **工具说明（`observed`）**：
  - 未安装 `OpenDesigner`（遵守「不装依赖」硬约束，改用手动代码审计 + 仓库内置 `ds:*` 脚本）。
  - `bun run audit:tokens` 因当前工作树未安装 `playwright-core` 未运行（已记入 `omitted`）。
- **盘点页面路由（`observed`，共 13 个 `page.tsx`）**：
  - 公开页：`/`（落地页）、`/privacy`、`/terms`、`/certificate/[code]`、`/payment/return`
  - 应用页：`/app`（5 视图：`today | plans | steps | timeline | calendar`）、`/task/[id]`、`/task/parity-probe`（探针页）
  - 管理页：`/admin`、`/admin/courses`、`/admin/providers`、`/admin/usage`、`/admin/users`

---

## 2. 现有在用设计模式（`observed`）

### 2.1 色彩体系

| 角色 | 浅色（奶油本色 `:root`） | 深色（墨黑暗面 `.dark`） | 实际代码载体 |
|---|---|---|---|
| 全局纸面底色 | `#F5F2EA`（`--cream`） | `#12100D` | `bg-cream` / `bg-background` |
| 抬升面（输入框 / soft 卡） | `#FAF8F3`（`--cream-light`） | `#1C1915` | `bg-cream-light` |
| 卡片与弹层底色 | `#FFFFFF`（`--card`） | `#1C1915` | `bg-card` |
| 深色带（页脚 / 隐私段 / Toast） | `#0E0D0B`（`--dark`） | `#0B0A08` | `bg-band-dark` |
| 主文字 / 选中底 | `#111111`（`--ink`） | `#F3EEE3` | `text-ink` / `bg-ink` |
| 次级 / 三级文字 | `#5E5B53` / `#6E6B62` | `rgba(243,238,227,.74/.56)` | `text-text-2` / `text-text-3` |
| 卡片 / 输入 / 强调 / 深带描边 | `#E6E1D3` / `#E1DCCF` / `#C9C3B2` / `#2B2924` | `#332E26` / `#3A342B` / `#4A4338` / `#241F19` | `border-bd-*` |
| 点缀黄（进行中 / focus 环 / 深带 CTA） | `#F5C518`（`--accent`），可读黄字 `#7A5F00` | `#F5C518`，可读黄字 `#F0D06A` | `bg-accent` / `text-accent-ink` / `outline-accent` |
| 语义状态色（成功 / 警示 / 错误与暖底强调） | `#3F6B2F` / `#8A6200` / `#A8331B` | `#8FB4A7` / `#D8C784` / `#E4795E` | `text-success` / `warning` / `error` |
| 时间色谱（L1→L6 认知层级） | `#789888` / `#B8A65D` / `#CC8438` / `#D84C32` / `#A45B46` / `#344C67` | 同左（色块不变，文字换 `--bloom-text-1..6`） | `BLOOM_CHROMATIC` / `ChromaticTrack` / `ChromaticTag` |
| 会员用量四色 | `#3F6B2F` / `#8A6200` / `#B4632A` / `#344C67` | `#8FB4A7` / `#D8C784` / `#E2A46E` / `#9FB8D4` | `bg-quota-*` / `text-quota-*` |

### 2.2 字体与字号层级

- **零网络字体（`observed`）**：`globals.css` 明确停用 Google Fonts / `next/font`，全站使用系统栈：
  - 正文 `--font-sans`：`"PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", "Source Han Sans SC", "Hiragino Sans GB", system-ui, sans-serif`
  - 等宽 `--font-mono`：`"JetBrains Mono", ui-monospace, "SFMono-Regular", "Cascadia Mono", "Segoe UI Mono", Menlo, Consolas, monospace`
  - 标题衬线 `.font-chromatic`：`Georgia, "Noto Serif SC", "Songti SC", "SimSun", serif`（`letter-spacing: -0.02em`）
- **注册字号梯度（`observed`，`globals.css` `@theme inline`）**：`9.5px (2xs)` → `10px (micro)` → `11px (caption)` → `12px (body-sm)` → `13px (body)` → `15px (body-lg)` → `17px (title-sm)` → `19px (title)` → `24px (title-lg)` → `28px (display-sm)` → `40px (display)` → `48px (display-lg)`。
- **移动端输入兜底（`observed`）**：`@media (max-width: 640px)` 强制 `input, textarea, select { font-size: 16px !important; }` 防止 iOS 自动缩放。

### 2.3 圆角、间距与阴影

- **圆角档位（`observed`）**：`chip-sm: 4px`、`tag: 6px`、`tile: 8px`、`icon: 10px`、`field: 12px`、`card: 16px`、`popover: 20px`、`pill: 999px`（另保留 shadcn 兼容档 `sm 8 / md 12 / lg 16 / xl 20 / 2xl 24 / full 9999`）。
- **间距梯度（`observed`）**：Tailwind 4px 阶（允许档位：`0.5 / 1 / 1.5 / 2 / 2.5 / 3 / 4 / 5 / 6 / 8 / 10 / 12 / 16 / 20 / 24`）。
- **阴影策略（`observed`）**：「几乎无阴影」，卡片靠白卡/暖纸底 + `1px` 细描边分层；仅下拉/弹层/悬浮胶囊使用 `--shadow-sm` / `--shadow-md` / `--shadow-lg` / `--shadow-float`。

### 2.4 核心组件样式与状态（`observed`）

- **Button（`button.tsx`）**：`@base-ui/react/button` + `cva`，10 变体（`default / outline / secondary / ghost / destructive / link / accent / app / cream / onDark`）× 9 尺寸（`default h-11 / xs h-30 / sm h-38 / lg h-14 / icon 40 / icon-xs 24 / icon-sm 32 / icon-lg 44 / full`）。交互态含 `hover`、`active:translate-y-px`、`focus-visible:outline-2 outline-accent`、`disabled:opacity-50`。
- **Card（`card.tsx`）**：3 档底色（`base` 白卡 / `soft` 浅奶油 / `dark` 深色带）× 2 尺寸（`default p-6` / `sm p-4`），统一 `rounded-card` + `1px` 边框。
- **Input / Textarea / SearchField（`input.tsx`）**：`rounded-field` + `bg-cream-light` + `border-bd-field`，`default h-11` / `lg h-14`，支持 `invalid`、`onDark`、`disabled`；聚焦切换 `border-ink` + 点缀黄外环阴影。
- **Modal / ConfirmDialog（`modal.tsx` / `confirm-dialog.tsx`）**：手写 `createPortal`，7 层 z-index（`newTask: 100` → `drawer: 150` → `detail: 200` → `confirm: 300` → `ritual: 350` → `danger: 360` → `milestone: 400`），支持 `placement="center" | "bottom"` 与 `busy` 锁定；中文模式下自动隐藏 `eyebrow`。
- **三态统一语言（`observed`）**：`CheckBox`、`CheckMark`、`Badge`、甘特条共用 `todo / live / done` 三态（待开始描边、进行中点缀黄、已完成墨底）。

### 2.5 布局结构（`observed`）

- **落地页（`/`）**：整页滚动（`.lp`），`Band` 三色交替（`cream` / `cream-light` / `band-dark`），版心 `min(1200px, 100% - 80px)`（`<680px` 为 `calc(100% - 44px)`），`1180px` 以上分栏（`560px_1fr`、`1fr_400px`、`380px_1fr`）。
- **App 工作区（`/app`）**：外层 `body` `overflow: hidden`，内部滚动。
  - 顶栏 `TopNav`：桌面 `76px` / 移动 `60px`，集成品牌、横向主导航（`≥768px`）、日期、成长徽标、新建、通知、命令面板、明暗切换、购买次数、账户入口。
  - 移动端底部导航 `MobileTabBar`（`<768px`）：固定底栏 `56px + safe-area-bottom`。
  - 今日视图 `TodayView`：`lg` 起两列 `340px_1fr`（`2xl` 为 `360px_1fr`），小屏堆叠并预留 `calc(148px + safe-area-bottom)`。
  - 右侧 AI 面板 `RightPanel`：桌面可折叠固定右栏（展开 `350px` / 折叠 `36px`）；`≤1024px` 转为右下悬浮按钮 + `82vh` 底部抽屉（`drawer` 层）。

---

## 3. 发现的不一致与设计债务（只记录，不修复）

### 3.1 高优先级：两代视觉语言冲突与文档漂移

| # | 问题 | 实测位置 | 分类 |
|---|---|---|---|
| A1 | **顶栏圆角体系撕裂**：`TopNav` 中新建按钮为裸 `<button>`（无圆角）、命令面板与主题切换把 `IconButton` 强行覆写为 `rounded-none`（0px 直角）；同栏右侧紧邻的 `PurchaseCreditsButton` 却是 `rounded-icon`（10px），`UserBadge` 为 `rounded-full`；而移动端 `MobileTabBar` 用 `rounded-pill`（999px）+ 点缀黄指示条，与桌面端朱红下划线不统一 | `src/components/layout/top-nav.tsx:154-184`、`src/components/layout/mobile-tab-bar.tsx:18-20,60-72` | `observed` |
| A2 | **AI 面板配色文档与实现相反**：`docs/design-system/design-system.md`（§Card）与 `rules.md`（R10）仍要求 AI 面板必须使用 `tone="dark"` 深色带，但实际 `RightPanel` 已在「时间色谱」重构中全面改为暖纸底（`bg-cream text-ink`），注释明写「深色带语言已随时间色谱重构退场」 | `src/components/home/right-panel.tsx:11-12,186,218` vs `docs/design-system/design-system.md:55` | `observed` |
| A3 | **暗色模式 Hover / 边框硬编码漏洞**：`Button` 的 `default`/`app` 与 `Chip` 的 `selected` 写死 `hover:bg-black`；在 `.dark` 下 `bg-ink` 为浅米色 `#F3EEE3`，悬停会突变成纯黑。`IconButton` 的 `haspip` 小红点写死 `border-white`，深色模式下会露白圈 | `src/components/ui/button.tsx:35,50`、`src/components/ui/chip.tsx:24`、`src/components/ui/icon-button.tsx:28` | `observed` |
| A4 | **点缀色口径注释过时**：`globals.css:16-17` 注释仍写「黄色只出现在句号、顶点台阶、进行中状态、强调统计卡、深底眉题五处」，但实际 `Heading` 句点与 `GradusLogo` 顶点台阶已在 FB-19 改为朱红（`--error` / `#A8331B`）；`rules.md` R8 仍写「4 主题」，实际已收口为 2 档外观 | `src/app/globals.css:16-17`、`src/components/ui/heading.tsx:50`、`src/components/ui/gradus-logo.tsx:66`、`docs/design-system/rules.md:70` | `observed` |

### 3.2 中优先级：UI 原语内部不一致

| # | 问题 | 实测位置 | 分类 |
|---|---|---|---|
| B1 | **按钮尺寸与圆角规则内部混用**：`Button` 的 `default/xs/sm/full` 为 `rounded-pill`，`lg/icon/icon-lg` 为 `rounded-field`（12px），`icon-sm` 为 `rounded-icon`（10px），`icon-xs` 为 `rounded-tile`（8px）；且 `IconButton` 默认用 `rounded-field`（12px）而非 `--radius-icon`（10px）。同时 `Button` 注释称 `variant="app"` 与 56px 输入框同高，但默认 `size="default"` 实为 `h-11`（44px） | `src/components/ui/button.tsx:20-31,49-50`、`src/components/ui/icon-button.tsx:15` | `observed` |
| B2 | **UI 原语自身包含多处裸字号与任意值间距**：`button.tsx` 含 `text-xs/sm/base` 与 `h-[30px]/h-[38px]/px-[15px]/px-[26px]/px-[30px]`；`card.tsx` 含 `text-[16px]`、`text-sm`；`heading.tsx` 四个 spec 全部用 `text-[26/28/38/44/64px]` 未迁至 `--text-display*`；`stat.tsx` 含 `text-[28px]/text-[14px]/ml-[3px]/mt-[7px]/gap-3.5`；`badge.tsx` 与 `chip.tsx` 含 `px-[9px]/px-[11px]/px-[14px]/py-[5px]/py-[7px]` | `src/components/ui/button.tsx`、`card.tsx`、`heading.tsx`、`stat.tsx`、`badge.tsx`、`chip.tsx` | `observed` |
| B3 | **输入框聚焦态细节不齐**：`Input` 与 `Textarea` 聚焦阴影用硬编码 `rgba(245,197,24,.28)`，`SearchField` 用 `.24`；`Textarea` 的 `onDark` 有聚焦阴影，而 `Input` 的 `onDark` 缺失聚焦阴影 | `src/components/ui/input.tsx:32-33,62-63,90` | `observed` |
| B4 | **弹层关闭钮与投影未复用原语/令牌**：`Modal` 内置关闭按钮为裸 `<button>`（`34×34 rounded-field`），未复用 `IconButton`；面板投影写死 `shadow-[0_60px_120px_-30px_rgba(14,13,11,.6)]` 而未使用已注册的 `--shadow-float`；底部抽屉圆角写死 `rounded-t-[20px]` 而非 `rounded-t-popover` | `src/components/ui/modal.tsx:106,108,124-132` | `observed` |
| B5 | **CardContent 负边距与 Card 内边距不匹配**：`Card` 默认 `p-6`（24px）、`sm` 为 `p-4`（16px），但 `CardContent` 写 `-mx-4` / `-mx-3`（16px / 12px），与容器水平内边距不一致 | `src/components/ui/card.tsx:29-30,89` | `observed` |
| B6 | **1.5px 细描边未收口**：`globals.css` 注释确认 `@utility hairline { border-width: 1.5px; }` 在浏览器实测仍被压成 `1px`，导致 `CheckBox`、`CheckMark` 与探针检查存在长期偏差 | `src/app/globals.css:417-426` | `observed` |
| B7 | **Toast 语义图标全同色**：`sonner.tsx` 中 `success / info / warning / error` 四类图标全部使用 `text-accent`（黄色），错误态未用 `text-error-on-dark` 区分 | `src/components/ui/sonner.tsx:20-26` | `observed` |

### 3.3 全仓自动化脚本检出汇总（`observed`）

| 脚本 | 结果 | 关键发现 |
|---|---|---|
| `bun run ds:tokens` | 593 处阻断级违规 / 85 文件（基线 595 / 86，未恶化）+ 130 处任意值宽高/定位 | 分类统计（按输出行 595 处）：内联样式 170、Tailwind 默认字号（`text-sm/xs` 等）121、任意值间距 98、任意值字号 68、档位外间距（如 `py-3.5`/`pl-9`）64、裸色值 35、任意值圆角 9、其他 30。重灾区：`membership-modal.tsx`（73）、`certificate-card-body.tsx`（54）、`code-manager-tab.tsx`（44）、`notification-center.tsx`（42）、`weekly-report-card-body.tsx`（39）、`mailer.ts`（26，邮件 HTML 使用 Tailwind zinc/gray 裸色）、`command-palette.tsx`（16，大量内联 px 与 `rgba(14,13,11,.6)`） |
| `bun run ds:imports` | **失败（exit 1）**：2 处基线回归 | `src/components/admin/user-admin.tsx:605`（本地 `StatusPill` 未登记且未用 `Badge`/`Tag`）、`src/components/membership/purchase-credits-button.tsx:8`（薄封装 `*Button` 未登记白名单） |
| `bun run ds:ui` | **失败（exit 1）**：3 个页面未登记 | `/admin`、`/admin/usage`、`/admin/users` 未登记至 `scripts/ds-check/ui-adoption-map.json`；已登记页面存量 Token 债务 119 处 |
| `bun run ds:vars` | 6 处未注册变量 + 32 个零引用 Token | 6 处局部计算变量（`gantt-bar` `--s`/`--c`、`gantt-chart` `--g-lab`、`modal` `--modal-z`）；32 个注册后零引用的废弃候选 Token（含 `--shadow-float`、`--duration-*`、`--ease-bounce`、`--color-sidebar-*`、`--color-chart-*` 等） |
| `bun run audit:colors` | 通过（0 处超基线） | `share-card-modal.tsx` 已清零（原基线 125 处可收紧） |

### 3.4 图标与界面语言细节

- **图标尺寸越界（`observed`）**：`top-nav.tsx:163` 使用 `<Plus size={13} />`，`right-panel.tsx:172,230,246` 使用 `size={15}` / `size={13}`，不在 `rules.md` R1 约定的 `12/14/16/20/24/32/48` 档位内。
- **中文界面英文眉题残留（`observed`）**：`Modal`（`modal.tsx:118`）与 `GradusLogo`（`gradus-logo.tsx:74`）已按 `useChinese()` 在中文下隐藏英文眉题/副标；但 `Eyebrow` 默认仍带 `uppercase` 等宽样式，`ConfirmDialog` 传入 `eyebrow="CONFIRM · 不可逆操作"`（中文模式被 `Modal` 隐藏，英文模式显示中英混排）。

---

## 4. `omitted`（本次审计未覆盖或待确认项）

以下内容本次静态代码审计**未实测或未确认**，不得在规范中臆测：

1. **真实浏览器渲染与视觉核验（`omitted`）**：未启动 dev server 与 Playwright（当前工作树缺 `playwright-core`），未实测 `audit:design` / `audit:parity` / `audit:modals` / `audit:tokens`，未截图检查暗色模式实际对比度与各断点溢出情况。
2. **管理后台与边缘页面细节（`omitted`）**：`/admin`、`/admin/courses`、`/admin/providers`、`/admin/usage`、`/admin/users`、`/payment/return`、`/privacy`、`/terms`、`/certificate/[code]` 的逐组件交互态、空态、错误态未逐页展开审查。
3. **分享海报与邮件视觉口径（`omitted`）**：`certificate-card-body.tsx`、`weekly-report-card-body.tsx`、`src/lib/email/mailer.ts` 是否纳入站内 Token 体系或维持独立静态纸张/邮件模板，待决策。
4. **未决视觉方向冲突（`omitted` / 需决策）**：见 `DESIGN.md` 的 `omitted` 与待确认清单（特别是「顶栏直角 vs 卡片/按钮圆角」、「AI 右栏暖纸底 vs 深色带」的最终收敛方向）。
