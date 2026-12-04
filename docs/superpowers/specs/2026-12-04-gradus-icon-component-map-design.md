# Gradus 项目级 UI 组件替换与代码映射设计

- 日期：2026-12-04
- 状态：已实施，自动化验收通过，人工视觉复核待补
- 范围：设计文档，不包含业务代码实施
- 方案：建设 Gradus 专属的 UI 替换机制，确保改版不会出现新旧界面混用

## 0. 一句话理解

这套设计只服务 Gradus，不追求做成通用组件库。

以后更换 UI 时，理想流程是：

1. 改颜色、圆角、间距、字体等设计变量，全站主题一起变。
2. 改 Button、Card、Input、Modal 等核心组件，所有使用它们的地方一起变。
3. 只有确实需要调整页面结构时，才改对应功能组件。
4. 系统自动列出仍在使用旧样式的页面，避免出现“改了一半，另一半还是旧版本”。

图标只是这套机制中的一部分，不是最终目标。

## 1. 背景

Gradus 已有设计系统、UI 原语和 `lucide-react` 依赖，也已经有一组设计检查脚本。当前真正缺少的是“项目级替换保障”：

- 改核心组件时，无法快速确认哪些页面已经接入、哪些页面仍保留旧样式。
- 同一语义在不同页面可能使用不同图标或不同组件写法。
- 部分页面仍可能绕过 UI 原语，手写按钮、徽章、弹窗或颜色。
- 图标尺寸、描边和文本字形存在存量差异。
- 设计对象、UI 原语、功能组件和页面入口之间缺少完整采用关系表。

因此，本设计的目标不是做一套抽象通用组件库，而是把 Gradus 自己的 UI 做成“可统一替换、可检查残留、可逐页验收”的项目系统。

## 2. 目标与非目标

### 2.1 目标

1. 让颜色、圆角、间距、字体等主题改动能通过设计变量全站生效。
2. 让 Button、Card、Input、Modal 等核心组件的改动能覆盖所有已接入页面。
3. 建立 Gradus 页面与组件的采用关系表，明确每个页面依赖哪些核心组件。
4. 自动发现绕过 UI 原语、仍使用旧样式的页面和组件。
5. 为高频 UI 语义建立唯一图标映射，消除同义不同形。
6. 将文本字形和手写 SVG 的整改纳入分批迁移。
7. 为每次 UI 改版提供可重复的验收清单和截图基线。

### 2.2 非目标

- 不做跨项目通用组件库，只服务 Gradus 当前产品结构。
- 不引入新的图标依赖。
- 不重画 Lucide 通用字形。
- 不替换品牌 Logo、社交平台品牌标或数据可视化图形。
- 不自动替换服务端生成的 Markdown 内容中的 emoji。
- 不在本轮实施业务代码迁移。
- 不新建通用 `src/components/icons.tsx` 或 `ui/index.ts`。

## 3. 现状基线

| 项目 | 当前状态 | 设计结论 |
|---|---|---|
| 图标库 | `lucide-react` 已安装 | 继续使用，ISC 许可 |
| 导入规则 | UI 原语深路径导入；图标直接具名导入 | 保持现状 |
| 图标数量 | 约 83 个 Lucide 图标 | 不需要重建注册表 |
| 导航真源 | `src/components/layout/nav-items.ts` | 继续作为视图图标真源 |
| 成长图标真源 | `src/components/home/level-badge.tsx` 的 `LEVEL_ICONS` | 保留并统一尺寸 |
| 能力图标真源 | `src/components/landing/capabilities.tsx` 的 `CAPABILITIES` | 保留并统一尺寸 |
| 手写 SVG | 顶栏搜索、社交品牌标、进度环等 | 搜索迁移；品牌与数据图形保留 |
| 文本字形 | `✓`、`○`、`✕` 等散落在组件和数据层 | 按语义迁移，不做全局替换 |
| 颜色债 | 通知中心使用 Tailwind 默认色 | 改为语义 Token |

## 4. 方案决策

### 4.1 采用方案 A：Lucide 直接导入 + 契约 + 映射

理由：

- 与 `docs/design-system/rules.md` 的 R1 规则一致。
- 与 `docs/design-system/design-system.md` 的既成事实一致。
- 改动范围可控，不需要迁移全部图标调用。
- Lucide 本身是单一字形来源，直接导入不违反“单一出处”原则。
- 后续可通过文档、Lint 规则和设计审计约束使用方式。

### 4.2 不采用通用 `Icon` 封装

通用封装会带来以下成本：

- 与现有直接导入规则冲突。
- 需要迁移 83 个图标及大量调用点。
- 容易形成第二套图标名和类型系统。
- 对当前项目收益低于维护成本。

### 4.3 可视化 UI Atlas 作为可选第二阶段

现有 `/task/parity-probe` 已承担任务详情与弹层探针。后续可在同一探针体系下扩展图标与组件样例，但不作为本轮实施前置条件。

### 4.4 Gradus 专属的四层替换机制

| 层 | 作用 | 修改后影响范围 |
|---|---|---|
| 设计变量 | 颜色、圆角、间距、字体、阴影 | 全站主题 |
| UI 原语 | Button、Card、Input、Modal、Badge 等 | 所有接入页面 |
| 功能组件 | TopNav、TaskRow、ResourceCard 等 | 使用该组件的页面 |
| 页面采用表 | 记录每个页面用了哪些原语和功能组件 | 改版验收与残留检查 |

原则：

- 能通过设计变量解决的，不逐页改样式。
- 能通过 UI 原语解决的，不逐页复制组件。
- 功能组件只保留 Gradus 自己的业务组合，不追求抽象成万能组件。
- 每个页面必须能回答“我用了哪些核心组件”。
- 旧样式只有在采用表中被标记为待迁移，且数量持续减少，才允许存在。

## 5. 图标契约

### 5.1 基础规格

| 项目 | 规定 |
|---|---|
| 字形来源 | Lucide |
| viewBox | `0 0 24 24` |
| 描边 | `strokeWidth={2}` |
| 端点与拐角 | `round` |
| 颜色 | `currentColor`，由容器语义 Token 控制 |
| 填充 | 默认无填充；Lucide 自带实心元素除外 |
| 禁用效果 | 渐变、滤镜、外链字体、`<text>`、位图 |
| 装饰图标 | `aria-hidden="true"`、`focusable="false"` |
| 纯图标按钮 | 必须提供可读 `aria-label` |
| 加载状态 | 优先 `Loader2` + `motion-safe:animate-spin` |
| 选中状态 | 用颜色、底色、字重表达，不通过加粗描边表达 |

### 5.2 尺寸档位

| 档位 | 尺寸 | 典型场景 |
|---|---:|---|
| `xs` | 12px | Tag、紧凑徽章、复选框内勾 |
| `sm` | 14px | 小按钮、列表行尾、成长等级 |
| `md` | 16px | 默认按钮、输入框、弹窗关闭钮、Toast |
| `lg` | 20px | 导航、卡片图标、页头操作 |
| `xl` | 24px | 空状态、功能图标、结果页 |
| `2xl` | 32/48px | 空状态主视觉、庆祝结果 |

迁移期间允许存量尺寸暂时存在，但新增代码必须使用上表档位。存量通过分批迁移收敛，不做一次性全仓替换。

### 5.3 颜色规则

- 浅底默认 `text-ink` 或 `text-text-2`。
- 深底默认 `text-on-dark` 或 `text-on-dark-2`。
- 品牌强调使用 `text-error`；黄色只用于深色带和“进行中”状态。
- 成功使用 `text-success`，警告使用 `text-warning`，错误使用 `text-error`。
- 禁止在组件中写死 hex、rgb 或 Tailwind 默认调色板色。
- 图标颜色必须继承容器，不在 SVG 内写死主题色。

## 6. 语义映射

### 6.1 视图导航

| 语义 | 图标 | 真源 |
|---|---|---|
| 今日路线 | `CalendarDays` | `NAV_ITEMS` |
| 任务色谱 | `ListTodo` | `NAV_ITEMS` |
| 拾级天梯 | `TrendingUp` | `NAV_ITEMS` |
| 接续排期 | `Clock` | `NAV_ITEMS` |
| 日历 | `CalendarRange` | `NAV_ITEMS` |

主导航、移动端底部导航和命令面板必须复用 `NAV_ITEMS` 的图标。禁止为同一视图另选 `Star`、`FolderOpen`、`Milestone` 等近似图标。

### 6.2 动作与状态

| 语义 | 图标 | 使用约束 |
|---|---|---|
| 新建 | `Plus` | 全站唯一新建动作 |
| AI 规划/生成 | `Sparkles` | 仅用于 AI 相关动作或状态 |
| 搜索 | `Search` | 替换顶栏手写 SVG |
| 通知 | `Bell` | 未读状态同时提供数字或圆点 |
| 完成 | `Check` | 替换文本 `✓` |
| 关闭 | `X` | 弹窗、标签、筛选清除 |
| 外链 | `ExternalLink` | 离开当前页面或打开原链接 |
| 标签 | `Tag` | 标签筛选与编辑 |
| 会员 | `Crown` | 会员、权益、顶级成长等级 |
| 警告 | `TriangleAlert` | 确认、警示、风险提示 |
| 内联错误 | `CircleAlert` | 页面或卡片内错误 |
| Toast 错误 | `OctagonX` | 全局 toast 错误 |
| 加载 | `Loader2` | 异步操作进行中 |

### 6.3 数据层图标键

`src/lib/resource-display.ts` 等数据层目前使用 `✓`、`✕`、`↪` 等字符串。迁移时改为语义键，例如 `check`、`x`、`arrow-up-right`、`circle`，由渲染组件映射到 Lucide。

约束：

- 数据层不直接保存 emoji 或 SVG 字符串。
- 不做全局 sed 替换。
- 每个字段按业务语义单独映射。
- 同一语义键只能对应一个图标。

## 7. UI 组件代码地图

| 设计对象 | 代码入口 | 图标规则 |
|---|---|---|
| 品牌标识 | `src/components/ui/gradus-logo.tsx` | 品牌资产，不走 Lucide |
| 主按钮 | `src/components/ui/button.tsx` | 由 size 自动控制 12/14/16px |
| 图标按钮 | `src/components/ui/icon-button.tsx` | 40px 容器，默认 16px 图标 |
| 搜索框 | `src/components/ui/input.tsx` | `SearchField.icon` 固定 16px |
| 徽章/标签 | `src/components/ui/badge.tsx` | 图标 12–14px，不承担唯一语义 |
| Chip | `src/components/ui/chip.tsx` | 图标 14px，与文字间距 6px |
| 三态复选框 | `src/components/ui/check-box.tsx` | `Check` 12px；live 用圆点 |
| 弹窗 | `src/components/ui/modal.tsx` | 标题图标 16–20px，关闭钮 16px |
| 确认弹窗 | `src/components/ui/confirm-dialog.tsx` | `AlertTriangle` 16px |
| 卡片 | `src/components/ui/card.tsx` | 容器负责颜色，图标继承 `currentColor` |
| 统计卡 | `src/components/ui/stat.tsx` | 无固定图标槽；辅助图标放 `foot` |
| 标题 | `src/components/ui/heading.tsx` | 不使用图标；强调仅通过 `accentDot` |
| 眉题/等宽信息 | `src/components/ui/eyebrow.tsx` | 不使用图标，保持文字层级 |
| 时间色谱轨 | `src/components/ui/chromatic-track.tsx` | 数据语义图形，不使用 Lucide |
| 层级标签 | `src/components/ui/chromatic-tag.tsx` | 色块即语义，不重复添加图标 |
| 能力卡 | `src/components/landing/capability-card.tsx` | 40px 图标盒，图标 20px |
| 成长等级 | `src/components/home/level-badge.tsx` | `LEVEL_ICONS` 为真源，图标 14px |
| 空/错误状态 | `src/components/home/view-state-card.tsx` | 图标 24px，容器 46px |
| Toast | `src/components/ui/sonner.tsx` | 16px，固定状态映射 |
| AI 状态 | `src/components/ui/ai-pill.tsx` | 加载圈保留 CSS |
| 通知中心 | `src/components/notifications/notification-center.tsx` | 图标 16px，使用语义 Token |
| 命令面板 | `src/components/home/command-palette.tsx` | 视图图标复用 `NAV_ITEMS` |
| 顶栏 | `src/components/layout/top-nav.tsx` | 搜索改为 Lucide `Search` |
| 移动导航 | `src/components/layout/mobile-tab-bar.tsx` | 图标 20px、描边 2 |
| 资源行 | `src/components/task/subtask-resource-row.tsx` | 外链图标 14px |
| 分享卡 | `src/components/share/share-card-modal.tsx` | 模板选项 emoji 作为 UI 图标迁移 |

## 8. 分层架构

```text
设计 Token
  ↓
UI 原语 src/components/ui
  ↓
功能组件 home / task / landing / layout
  ↓
页面 src/app
```

约束：

- 页面组件不直接定义一次性图标按钮、徽章或弹窗。
- 功能组件组合 UI 原语，不复制原语样式。
- Lucide 只在 UI 原语或功能组件中直接导入。
- 品牌标识、社交品牌标和数据可视化图形作为明确例外。

## 9. 迁移范围

### 9.1 必须迁移

- 顶栏手写搜索 SVG。
- `CheckBox`、`CheckMark` 中的文本 `✓`。
- 命令面板中的 `✓`、`○`。
- 子任务行、甘特条、流水线节点中的完成态文本字形。
- 通知中心的 Tailwind 默认调色板色。
- 分享卡模板选项中的功能性 emoji。
- `resource-display.ts` 中的数据层图标字符串。

### 9.2 保留

- `GradusLogo` 品牌标识。
- 社交平台官方品牌 SVG。
- 进度环等数据可视化 SVG。
- 文案和流程说明中的 `→`。
- 快捷键提示中的 `↑↓`、`↵`、`⌘K`。
- 注释中的 emoji。
- 服务端生成的 Markdown 学习资源内容中的 emoji。

## 10. 分批实施顺序

### P0：语义冲突与规则违规

1. 命令面板复用 `NAV_ITEMS` 视图图标。
2. 通知中心默认色改为语义 Token。
3. 顶栏搜索 SVG 替换为 `Search`。

### P1：文本字形迁移

1. 先迁移 UI 原语：`CheckBox`、`CheckMark`。
2. 再迁移任务列表、甘特、流水线和命令面板。
3. 最后处理分享卡模板选项与资源状态数据层。

### P2：尺寸与描边收敛

1. 新增代码统一使用尺寸档位和 `strokeWidth={2}`。
2. 按组件逐批收敛存量尺寸。
3. 不批量修改无关页面。

### P3：项目级替换保障

1. 建立 Gradus 页面采用表，记录每个页面使用的 UI 原语和功能组件。
2. 新增 UI 采用报告，列出绕过原语、旧样式和待迁移页面。
3. 将旧样式纳入基线棘轮：只允许减少，不允许新增。
4. 更新设计系统、前端 Wiki 和组件代码地图。
5. 为 `ds-check` 增加可选检查：非 2 描边、默认调色板色、页面手写 SVG。

## 11. 验证标准

### 11.1 自动化检查

实施后至少运行：

```bash
bun run ds:imports
bun run ds:tokens
bun run ds:vars
bun run lint
bun run build
```

涉及数据层图标键时，补充相应单元测试。

### 11.2 视觉检查

- 390px 移动端与桌面端各截图一组。
- 检查 12/14/16px 小尺寸可辨识度。
- 检查 24/48px 大尺寸光学平衡。
- 检查全部主题与深色模式下的对比度。
- 检查图标与文字基线、间距和点击区域。
- 检查 reduced motion 下加载与脉冲状态。

### 11.3 验收条件

- 同一视图在导航和命令面板中使用同一图标。
- 新增 UI 图标不使用默认调色板色或非 2 描边。
- 核心完成态不再依赖文本 `✓`、`○`。
- 顶栏不再手写搜索 SVG。
- 组件代码地图覆盖全部 UI 原语和主要功能组件。
- 既有品牌资产与数据可视化图形未被误替换。
- 每个核心页面都能在采用表中查到所用组件。
- UI 采用报告中没有未登记的旧样式新增。
- 改版前后关键页面截图可逐页对照，没有意外残留旧视觉。

### 11.4 UI 采用报告

UI 采用报告是防残留的核心交付物。每次 UI 改版后运行，输出：

- 页面/路由清单。
- 每个页面使用的 UI 原语和功能组件。
- 绕过 UI 原语的手写控件数量。
- 旧样式基线数量与变化。
- 待迁移项和负责人。
- 关键页面截图是否已更新。

报告不要求所有历史样式一次性清零，但必须满足：

1. 新增旧样式数量为 0。
2. 已接入新组件的老页面不会被漏掉。
3. 每个未迁移项都有明确原因和后续状态。

## 12. 风险与控制

| 风险 | 控制方式 |
|---|---|
| 全仓替换导致语义错配 | 按字段、按组件迁移，逐批复查 |
| 直接导入规则被新封装破坏 | 不新增通用 `Icon` 组件 |
| 小尺寸图标变得难辨认 | 优先删细节，不用加粗描边补偿 |
| 深色主题对比度不足 | 使用语义 Token，逐主题截图 |
| 分享卡 emoji 被误当内容删除 | 按“是否承担 UI 选项语义”判定 |
| 数据层图标键污染业务逻辑 | 数据层只存语义键，渲染层映射 Lucide |

## 13. Gradus 页面采用表

采用表只记录项目真实存在的页面和组件，不追求抽象覆盖所有产品。

| 页面/区域 | 主要功能组件 | 依赖的 UI 原语 | 改版检查点 |
|---|---|---|---|
| `/` 落地页 | Hero、Capabilities、HowItWorks、QuotaBand | Button、Card、Heading、Eyebrow、Badge、AiPill、ChromaticTrack | 首屏、能力卡、价格区、页脚 |
| `/app` 工作区 | TopNav、MobileTabBar、TodayRoute、Plans、Steps、Timeline、Calendar | Button、Card、Badge、Chip、Input、Modal、IconButton | 主导航、移动 Tab、各视图、空/错误态 |
| `/task/[id]` 任务详情 | TaskDetailHeader、SubtaskChecklist、SubtaskInspector、Gantt | Card、Badge、CheckBox、Button、Modal、ChromaticTag | 详情头、清单、资源、甘特 |
| 新建目标弹窗 | NewTaskInput | Modal、Textarea、Button、Chip、Tag、ChromaticTrack | 图标、输入区、标签区、底部操作 |
| 账号与会员 | AuthModal、AccountCenter、MembershipModal | Modal、Input、Button、Badge、ConfirmDialog | 登录、账户、会员、支付返回 |
| 通知与命令面板 | NotificationCenter、CommandPalette | IconButton、Badge、Button、ConfirmDialog | 触发器、面板、空态、危险确认 |
| `/payment/return` 支付返回 | WatchaReturnPanel | Card、Badge、Button | 处理中、成功、失败状态 |
| `/admin/providers` 管理页 | ProviderOrderForm | Button、Input、Card、Badge | 表单、排序、管理操作 |
| `/task/parity-probe` 探针 | 任务详情与弹层样例 | 全部相关 UI 原语 | 作为无数据库视觉回归入口 |

采用表后续由 UI 采用报告自动校验，避免文档与代码逐渐脱节。

## 14. 更换 UI 时的标准流程

1. 明确改版范围：只换主题，还是同时换组件形态。
2. 优先修改设计变量，不逐页写颜色和间距。
3. 修改需要变化的 UI 原语，例如 Button、Card、Modal。
4. 只修改结构确实变化的功能组件和页面。
5. 运行 UI 采用报告，处理所有未登记的新旧样式差异。
6. 按页面采用表逐页截图验收，确认没有旧版本残留。
7. 更新组件地图、采用表和设计基线。

这个流程保证后续改版是“替换系统”，不是“逐页猜哪里还要改”。

## 15. 项目特定原则

- 组件名和语义使用 Gradus 自己的语言，例如今日路线、任务色谱、拾级天梯。
- 不为假设中的其他产品预留抽象层。
- 一个组件只在 Gradus 中真实复用两次以上时，才考虑提取。
- 页面结构优先保持稳定，视觉变化尽量下沉到变量和原语。
- 允许少量页面专属组件，但必须登记在采用表中。
- 不为“完全通用”牺牲 Gradus 的开发速度和可读性。

## 16. 交付物

本设计批准后，实施阶段交付：

1. Gradus 项目级 UI 替换机制说明。
2. 图标契约、语义映射与组件代码地图。
3. Gradus 页面采用表。
4. UI 采用报告与旧样式基线检查。
5. P0–P3 代码和文档迁移。
6. 必要的单元测试与设计检查。
7. 桌面端和移动端截图验收记录。
8. 设计系统与前端 Wiki 同步更新。
