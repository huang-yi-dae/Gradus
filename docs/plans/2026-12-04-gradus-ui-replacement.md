# Gradus 项目级 UI 替换实施清单

- 日期：2026-12-04
- 状态：已实施（自动化验收通过，人工视觉复核待补）
- 设计依据：[项目级 UI 组件替换设计](../superpowers/specs/2026-12-04-gradus-icon-component-map-design.md)
- 范围：UI 采用保障、图标契约、组件迁移与文档同步；不修改业务逻辑

## Goal

让 Gradus 后续更换 UI 时，可以优先修改设计变量和核心组件，并通过页面采用表与自动报告发现旧样式残留，避免新旧界面混用。

## Architecture

- 保持 Next.js App Router 单体架构。
- 继续使用 `lucide-react` 直接具名导入，不新增通用 `Icon` 封装。
- UI 原语继续从 `@/components/ui/<file>` 深路径导入。
- 新增机器可读的 Gradus 页面采用表与 `ds:ui` 报告。
- 旧样式继续使用基线棘轮，只允许减少，不允许新增。
- 图标尺寸统一为 12/14/16/20/24/32/48，描边统一为 2。

## Current Baseline

| 检查 | 当前结果 | 说明 |
|---|---|---|
| `bun run ds:imports` | exit 0，0 违规 | R1/R2 已稳定 |
| `bun run ds:tokens` | exit 0，885 处 / 76 文件 | 存量基线棘轮，不要求本轮清零 |
| `bun run ds:vars` | exit 0，6 处基线豁免局部变量 | 均为既有豁免项 |
| UI 原语 | 17 个 `.tsx` 文件 | 不含测试文件 |
| 页面入口 | 6 个 `page.tsx` | `/`、`/app`、`/task/[id]`、`/task/parity-probe`、`/payment/return`、`/admin/providers` |

## Global Constraints

- 所有安装、脚本和测试使用 Bun。
- 不引入新依赖，不新建 `ui/index.ts`，不新建通用 `Icon` 组件。
- 不在页面中手写一次性按钮、徽章、弹窗或第二套 SVG。
- 颜色、字号、间距、圆角必须使用现有语义 Token。
- 一文件一组件；超过现有行数上限时按职责拆文件。
- 不做无关重构，不修改 API、数据库、AI 或支付逻辑。
- 不自动提交 Git，不自动修改版本号；如用户后续要求提交或发布，再按项目规则执行。
- 每批修改后运行对应测试与设计检查，最后运行 `bun run lint` 和 `bun run build`。
- UI 变更必须查看桌面端与 390px 移动端截图，不能只以构建通过作为验收。

## Definition of Done

- [x] 6 个真实页面全部进入采用表。
- [x] `bun run ds:ui` 能报告未登记页面、缺失文件、无 UI 原语页面和 Token 债务。
- [x] P0 语义冲突、默认色和手写搜索 SVG 已修复。
- [x] 核心 UI 原语中的文本 `✓` 已替换为 Lucide。
- [x] 主要任务列表、甘特、流水线和命令面板不再用文本字形表达状态。
- [x] 新增图标不使用非 2 描边或默认调色板色。
- [x] 设计系统、前端 Wiki 与组件地图同步更新。
- [x] 关键页面已完成截图与自动布局检查；人工视觉复核见验收记录。

---

### Task 1: 建立页面采用表与 UI 采用报告

**Depends on:** 无

**Files:**
- Create: `scripts/ds-check/ui-adoption-map.json`
- Create: `scripts/ds-check/ds-check-ui-adoption.mjs`
- Create: `scripts/ds-check/ds-check-ui-adoption.test.mjs`
- Modify: `scripts/ds-check/ds-report.mjs`
- Modify: `package.json`

**Interfaces:**
- Produces: `ui-adoption-map.json`，结构为 `{ routes: [{ route, entry, components, primitives, checkpoints }] }`。
- Produces: `bun run ds:ui`，输出页面登记、文件存在性、UI 原语导入和 Token 债务摘要。
- Consumes: `scripts/ds-check/_lib.mjs` 的 `walk`、`cleanedLines`、`isMain`。
- Consumes: `ds-check-tokens.mjs` 的 `runCheck`，只读取结果，不写基线。

- [x] **Step 1: 写采用报告失败测试**

覆盖以下 fixture：

1. 未登记的 `page.tsx` 必须报告。
2. 采用表引用了不存在的文件必须失败。
3. 已登记页面的入口与功能组件都没有任何 `@/components/ui/` 导入时必须报告。
4. 已登记页面、文件存在且使用 UI 原语时通过。
5. Token 债务按文件汇总，不影响采用表合法性判定。

Run: `bun test scripts/ds-check/ds-check-ui-adoption.test.mjs`
Expected: FAIL，模块尚不存在。

- [x] **Step 2: 录入 6 个真实页面**

在 `ui-adoption-map.json` 登记：

- `/` → `src/app/page.tsx`
- `/app` → `src/app/app/page.tsx`
- `/task/[id]` → `src/app/task/[id]/page.tsx`
- `/task/parity-probe` → `src/app/task/parity-probe/page.tsx`
- `/payment/return` → `src/app/payment/return/page.tsx`
- `/admin/providers` → `src/app/admin/providers/page.tsx`

每个页面登记主要功能组件、依赖的 UI 原语和改版检查点。功能组件不存在时在测试中立即失败，不允许留下过期条目。

- [x] **Step 3: 实现 `ds-check-ui-adoption.mjs`**

报告内容：

- `registeredPages`
- `unregisteredPages`
- `missingFiles`
- `pagesWithoutUiImports`（检查入口与登记的功能组件）
- `tokenDebtByFile`
- `summary`

退出码规则：

- 未登记页面、缺失文件、无 UI 原语页面：exit 1。
- Token 债务：只报告，由现有 `ds:tokens` 基线棘轮阻断新增。

- [x] **Step 4: 接入汇总报告与脚本**

在 `package.json` 增加：

```json
"ds:ui": "node scripts/ds-check/ds-check-ui-adoption.mjs"
```

在 `ds-report.mjs` 中把 `ds-check-ui-adoption` 加入第一层结果；报告 Markdown 增加“页面采用”段落。

- [x] **Step 5: 运行验证**

```bash
bun test scripts/ds-check/ds-check-ui-adoption.test.mjs
bun run ds:ui
bun run ds:report
```

Expected: 全部 exit 0；6 个页面已登记；无缺失文件；Token 债务被准确汇总。

---

### Task 2: 修复 P0 语义冲突与规则违规

**Depends on:** Task 1

**Files:**
- Modify: `src/components/layout/nav-items.ts`
- Modify: `src/components/home/command-palette.tsx`
- Modify: `src/components/notifications/notification-center.tsx`
- Modify: `src/components/layout/top-nav.tsx`
- Create: `src/components/home/command-palette.test.tsx`（如现有测试基础不足，使用纯映射测试替代）

**Interfaces:**
- Consumes: `NAV_ITEMS` 作为视图导航图标唯一真源。
- Produces: `navItemForView(view: NavView): RailNavItem`，供主导航、移动 Tab 和命令面板共同查找。
- Produces: 命令面板的视图命令与主导航使用相同 Lucide 组件。
- Produces: 通知中心状态图标只使用品牌语义 Token。

- [x] **Step 1: 写命令面板语义回归测试**

断言 `navItemForView` 返回的 `today`、`plans`、`steps`、`timeline` 图标与 `NAV_ITEMS` 对应项一致，并断言命令面板消费该函数。优先使用纯映射函数测试，避免依赖命令面板的完整交互环境。

Run: `bun test src/components/home/command-palette.test.tsx`
Expected: FAIL，当前使用 `Star`、`FolderOpen`、`Milestone` 等不同图标。

- [x] **Step 2: 命令面板复用导航真源**

在 `nav-items.ts` 增加 `navItemForView`，从 `NAV_ITEMS` 查找视图图标；命令面板改为消费该函数，删除独立的视图图标映射。日历如暂未接入命令面板，不在本任务新增功能，只保证已有视图一致。

- [x] **Step 3: 通知中心移除默认调色板色**

将 `text-amber-500`、`text-yellow-500`、`text-emerald-500`、`text-blue-500` 等替换为现有语义类。建议映射：

- 任务通知：`text-error` 或 `text-ink`
- 会员通知：`text-accent-ink`
- 成就通知：`text-success`
- 普通信息：`text-text-2`

不得新增裸色值。

- [x] **Step 4: 顶栏搜索改用 Lucide**

在 `top-nav.tsx` 导入 `Search`，删除内联搜索 SVG。保持现有 15px 视觉尺寸时，优先改用统一 16px 档位并检查布局。

- [x] **Step 5: 验证并收紧受影响基线**

```bash
bun test src/components/home/command-palette.test.tsx
bun run ds:imports
bun run ds:tokens
bun run ds:ui
```

确认 `notification-center.tsx` 与 `top-nav.tsx` 的 Token 违规数不增加；对确实减少的文件执行 `ds-check-tokens --write-baseline` 收紧基线。

Expected: 全部 exit 0；命令面板视图图标与 `NAV_ITEMS` 一致；顶栏无搜索 SVG；通知中心无默认调色板色。

---

### Task 3: 核心 UI 原语图标契约收敛

**Depends on:** Task 2

**Files:**
- Modify: `src/components/ui/check-box.tsx`
- Modify: `src/components/ui/button.tsx`
- Modify: `src/components/ui/icon-button.tsx`
- Modify: `src/components/ui/input.tsx`
- Modify: `src/components/ui/badge.tsx`
- Modify: `src/components/ui/chip.tsx`
- Modify: `src/components/ui/modal.tsx`
- Modify: `src/components/ui/confirm-dialog.tsx`
- Modify: `src/components/ui/sonner.tsx`
- Create: `src/components/ui/check-box.test.tsx`

**Interfaces:**
- Produces: `CheckBox` 完成态渲染 Lucide `Check`，不再渲染文本 `✓`。
- Produces: `CheckMark` 完成态同样使用 Lucide `Check`。
- Consumes: 既有 Button 自动图标尺寸规则，不新增图标封装。

- [x] **Step 1: 写复选框失败测试**

断言：

1. `state="done"` 的 markup 包含 `<svg`。
2. 不包含文本 `✓`。
3. 保留 `role="checkbox"`、`aria-checked` 和可读 `aria-label`。
4. `state="live"` 仍使用圆点，不引入新图标。

Run: `bun test src/components/ui/check-box.test.tsx`
Expected: FAIL。

- [x] **Step 2: 替换核心文本字形**

- `CheckBox`：`Check size={12} strokeWidth={2}`。
- `CheckMark`：`Check size={12} strokeWidth={2}`。
- 不为勾选另建实心变体，不通过加粗描边补偿小尺寸。

- [x] **Step 3: 统一原语图标尺寸**

按设计契约收敛：

- Button：沿用 12/14/16px 自动尺寸，不逐调用点覆盖。
- IconButton：默认子图标 16px。
- SearchField：`icon` 16px。
- Badge/Tag：12–14px。
- Modal 关闭钮：16px。
- ConfirmDialog：`AlertTriangle` 16px。
- Toaster：16px。

如修改 `IconButton` 的默认 SVG 尺寸，使用现有 `[&_svg:not([class*='size-'])]` 模式，避免逐页传 size。

- [x] **Step 4: 运行原语测试与设计检查**

```bash
bun test src/components/ui/check-box.test.tsx src/components/ui/input.test.tsx src/components/ui/card.test.tsx src/components/ui/modal.test.tsx
bun run ds:imports
bun run ds:tokens
bun run ds:vars
```

Expected: 全部 exit 0；核心原语无文本完成态；新增图标无非 2 描边。

---

### Task 4: 迁移任务视图中的文本状态字形

**Depends on:** Task 3

**Files:**
- Modify: `src/components/home/command-palette.tsx`
- Modify: `src/components/home/later-schedule-row.tsx`
- Modify: `src/components/home/steps-subtask-card.tsx`
- Modify: `src/components/home/subtask-line.tsx`
- Modify: `src/components/home/timeline-gantt-row.tsx`
- Modify: `src/components/task/gantt-bar.tsx`
- Modify: `src/components/task/pipeline-node.tsx`
- Modify: `src/components/landing/demo-band.tsx`
- Test: `src/components/home/subtask-line-model.test.ts`（如涉及模型输出）

**Interfaces:**
- Produces: 完成态统一使用 Lucide `Check`。
- Produces: 未完成/计划态使用 Lucide `Circle` 或保持无图标，不再使用文本 `○`。
- Consumes: 既有 `SubtaskMark`、`CheckBox` 和状态模型，不新增第二套状态逻辑。

- [x] **Step 1: 建立文本字形迁移清单**

搜索以下文件中的 `✓`、`○`、`✕`，逐行判定：

- 表达完成/未完成：迁移。
- 表达流程箭头或键盘提示：保留。
- 注释或测试断言字符串：不迁移。

- [x] **Step 2: 迁移命令面板与任务列表**

- 命令面板完成任务：`Check size={14} strokeWidth={2}`。
- 未完成任务：`Circle size={12} strokeWidth={2}`，或使用现有状态组件。
- `later-schedule-row`、`steps-subtask-card`、`subtask-line`、`timeline-gantt-row` 的完成标记统一改为 `Check`。

- [x] **Step 3: 迁移甘特与流水线**

- `gantt-bar.tsx`：完成态使用 `Check`，保持条内布局不跳动。
- `pipeline-node.tsx`：完成态使用 `Check`，未完成继续显示序号。
- `demo-band.tsx`：完成态使用 `Check`，不改变演示数据。

- [x] **Step 4: 验证交互与视觉**

```bash
bun test src/components/home/subtask-line-model.test.ts
bun run ds:imports
bun run ds:tokens
bun run lint
```

启动开发服务器，检查 `/app` 今日路线、任务色谱、拾级天梯、接续排期和 `/task/[id]` 详情。

Expected: 完成态大小一致；无文本 `✓/○`；点击区域和布局不变。

---

### Task 5: 迁移数据层、分享卡与剩余功能图标

**Depends on:** Task 4

**Files:**
- Modify: `src/lib/resource-display.ts`
- Modify: `src/components/share/share-card-modal.tsx`
- Modify: `src/components/landing/capability-card.tsx`
- Modify: `src/components/layout/mobile-tab-bar.tsx`
- Modify: `src/components/home/level-badge.tsx`
- Modify: `src/components/home/view-state-card.tsx`
- Create: `src/lib/resource-display.test.ts`

**Interfaces:**
- Produces: 资源状态数据层使用语义键，不再保存 `✓`、`✕`、`↪` 等图标字符串。
- Produces: 渲染层将语义键映射到 Lucide。
- Consumes: 现有资源状态枚举和分享卡模板数据，不改变业务含义。

- [x] **Step 1: 写资源状态语义键测试**

断言 `resource-display.ts` 返回稳定语义键，例如 `check`、`arrow-up-right`、`x`、`circle`，不返回文本字形。渲染映射测试断言每个键都有且只有一个 Lucide 组件。

Run: `bun test src/lib/resource-display.test.ts`
Expected: FAIL。

- [x] **Step 2: 改造数据层与渲染映射**

- 数据层只存语义键和标签。
- Lucide 映射放在组件或组件附近的纯映射文件中。
- 不做全局 sed；逐个状态字段核对语义。
- `unknown` 的 `⚪` 改为 `Circle` 或中性 Tag，不保留 emoji。

- [x] **Step 3: 分享卡模板选项图标化**

将 `🏆`、`📊`、`📜`、`🌑` 等功能性选项标记替换为 Lucide：

- 结业证书：`Award`
- 学习周报：`BarChart3`
- 典雅象牙：`ScrollText`
- 黑曜暗金：`Moon`

保留模板名称文案，不改变导出逻辑。

- [x] **Step 4: 收敛剩余尺寸**

- CapabilityCard：图标 20px。
- MobileTabBar：图标 20px、描边 2。
- LevelBadge：图标 14px。
- ViewStateCard：图标 24px。

- [x] **Step 5: 验证**

```bash
bun test src/lib/resource-display.test.ts
bun run ds:imports
bun run ds:tokens
bun run ds:ui
bun run lint
```

Expected: 数据层无图标字符串；分享卡选项无功能性 emoji；所有新增图标使用统一尺寸与描边。

---

### Task 6: 同步设计系统与项目知识页

**Depends on:** Task 5

**Files:**
- Create: `docs/design-system/icons-and-component-map.md`
- Modify: `docs/design-system/design-system.md`
- Modify: `docs/design-system/rules.md`
- Modify: `docs/design-system/tokens.md`（仅在新增图标尺寸说明时）
- Modify: `docs/knowledge/frontend.md`
- Modify: `docs/superpowers/specs/2026-12-04-gradus-icon-component-map-design.md`（状态改为“已实施，待验收”）

**Interfaces:**
- Produces: 图标契约、组件代码地图和页面采用表的正式知识页。
- Consumes: Task 1 的机器可读采用表与 Task 2–5 的最终实现。

- [x] **Step 1: 创建图标与组件地图知识页**

内容包括：

- Lucide 直接导入规则。
- 12/14/16/20/24/32/48 尺寸档位。
- `strokeWidth={2}` 与 `currentColor` 规则。
- 导航、动作、状态语义映射。
- UI 原语到代码文件映射。
- 品牌 SVG、社交 SVG、数据可视化例外。

- [x] **Step 2: 更新设计系统规则**

在 `rules.md` 增加或细化：

- 图标只能直接来自 Lucide，禁止页面手写通用 SVG。
- 新增图标不得使用非 2 描边。
- 纯图标按钮必须有无障碍名称。
- `ds:ui` 纳入体检流程。

- [x] **Step 3: 更新前端 Wiki**

在 `docs/knowledge/frontend.md` 增加：

- UI 采用表位置。
- `bun run ds:ui` 用途。
- 更换 UI 的标准流程。
- 组件地图知识页链接。

- [x] **Step 4: 文档一致性检查**

```bash
bun run ds:imports
bun run ds:tokens
bun run ds:vars
bun run ds:ui
```

Expected: 全部 exit 0；文档路径有效；无占位符；规则、脚本和实现一致。

---

### Task 7: 视觉验收与最终质量门禁

**Depends on:** Task 6

**Files:**
- Create: `docs/design-system/audits/2026-12-04-ui-replacement.md`
- Create: `docs/design-system/audits/2026-12-04-ui-replacement.json`（如采用结构化证据）
- Modify: `docs/superpowers/specs/2026-12-04-gradus-icon-component-map-design.md`（最终状态改为“已验收”）

**Interfaces:**
- Consumes: 全部已完成任务。
- Produces: 桌面端、390px 移动端、全部主题和关键交互状态的验收记录。

- [x] **Step 1: 运行完整自动化检查**

```bash
bun run test
bun run ds:imports
bun run ds:tokens
bun run ds:vars
bun run ds:ui
bun run ds:report
bun run lint
bun run build
```

Expected: 全部 exit 0。若 `bun run test` 或 `build` 因环境变量失败，记录精确阻塞，不宣称通过。

- [x] **Step 2: 截图关键页面**

至少覆盖：

- `/` 落地页：首屏、能力卡、价格区、页脚。
- `/app`：今日路线、任务色谱、拾级天梯、接续排期、日历、移动 Tab。
- `/task/[id]`：详情头、子任务清单、资源、甘特。
- 新建目标、通知、命令面板、账号与会员弹窗。
- `/payment/return` 与 `/admin/providers`。

每个页面检查桌面端与 390px 移动端。

- [x] **Step 3: 检查主题与状态**

- 全部主题与深色模式。
- hover、focus-visible、disabled。
- loading、empty、error。
- reduced motion。
- 12/14/16px 小图标可辨识度。

- [x] **Step 4: 运行 UI 采用报告并归档**

```bash
bun run ds:ui
```

确认：

- 无未登记页面。
- 无缺失组件文件。
- 无绕过 UI 原语的新页面。
- Token 债务未增加。
- 旧样式基线只减不增。

- [x] **Step 5: 记录最终验收**

在 `docs/design-system/audits/2026-12-04-ui-replacement.md` 记录：

- 修改文件清单。
- 自动化命令与退出码。
- 截图路径。
- 未迁移存量项及原因。
- 后续 UI 改版的标准操作入口。

## Follow-up（本轮不做）

- 在 `/task/parity-probe` 中增加完整 UI Atlas。
- 一次性清零 885 处历史 Token 债务。
- 重构分享卡导出内部实现。
- 修改任何业务 API、数据模型或支付流程。
