---
name: "拾级 Gradus 设计规范"
status: draft
version: "0.1.0-draft"
updated: "2026-12-15"
audit_ref: "docs/design/audit.md"
modules:
  palette: "@docs/design/palette.md"
  layout: "@docs/design/layout.md"
  components: "@docs/design/components.md"
  icons: "@docs/design/icons.md"
  motion: "@docs/design/motion.md"
  interaction: "@docs/design/interaction.md"
  3d: "@docs/design/3d.md" # not-applicable
source_of_truth:
  css_tokens: "src/app/globals.css"
  js_tokens: "src/lib/design-tokens.ts"
  primitives: "src/components/ui/"

# 以下参数默认标注为 observed（直接提取自代码真源），特殊项在行尾注释说明
colors:
  light: # 奶油本色 (:root)
    bg_page: "#F5F2EA"         # --cream
    bg_elevated: "#FAF8F3"     # --cream-light (输入框、soft 卡、chips)
    bg_card: "#FFFFFF"         # --card
    bg_band_dark: "#0E0D0B"    # --dark (深色带：页脚、隐私段、Toast)
    text_primary: "#111111"    # --ink
    text_secondary: "#5E5B53"  # --text-2
    text_muted: "#6E6B62"      # --text-3
    on_dark_primary: "#F5F2EA"
    on_dark_secondary: "rgba(245, 242, 234, 0.72)"
    on_dark_muted: "rgba(245, 242, 234, 0.58)"
    border_card: "#E6E1D3"     # --bd-card
    border_field: "#E1DCCF"    # --bd-field
    border_check: "#C9C3B2"    # --bd-check
    border_dark: "#2B2924"     # --bd-dark
    accent: "#F5C518"          # --accent (唯一点缀黄)
    accent_deep: "#E3B40F"     # --accent-deep
    accent_bright: "#FFD740"   # --accent-bright
    accent_ink: "#7A5F00"      # --accent-ink (黄柔底可读文字)
    accent_soft: "rgba(245, 197, 24, 0.16)"
    success: "#3F6B2F"
    success_soft: "rgba(63, 107, 47, 0.12)"
    warning: "#8A6200"
    warning_soft: "rgba(245, 197, 24, 0.16)"
    error_and_warm_emphasis: "#A8331B"  # --error (兼任暖纸底朱红强调)
    error_soft: "rgba(168, 51, 27, 0.10)"
    error_on_dark: "#E06C4A"
    gantt_done: "#D8D3C4"
  dark: # 墨黑暗面 (.dark，暖炭纸面)
    bg_page: "#12100D"
    bg_elevated: "#1C1915"
    bg_card: "#1C1915"
    bg_popover: "#201C17"
    bg_band_dark: "#0B0A08"
    text_primary: "#F3EEE3"
    text_secondary: "rgba(243, 238, 227, 0.74)"
    text_muted: "rgba(243, 238, 227, 0.56)"
    border_card: "#332E26"
    border_field: "#3A342B"
    border_check: "#4A4338"
    border_dark: "#241F19"
    accent: "#F5C518"
    accent_deep: "#FFD740"
    accent_ink: "#F0D06A"
    accent_soft: "rgba(245, 197, 24, 0.14)"
    success: "#8FB4A7"
    warning: "#D8C784"
    error_and_warm_emphasis: "#E4795E"
    error_on_dark: "#F0856A"
    gantt_done: "#4A433A"
  chromatic_bloom_levels: # L1→L6 认知层级固定色（不随主题换装）
    L1_remember: { fill: "#789888", text_light: "#456357", text_dark: "#A9C1B7" }
    L2_understand: { fill: "#B8A65D", text_light: "#6E5B16", text_dark: "#D8C784" }
    L3_apply: { fill: "#CC8438", text_light: "#8A4A18", text_dark: "#E2A46E" }
    L4_analyze: { fill: "#D84C32", text_light: "#A8331B", text_dark: "#F08A70" }
    L5_evaluate: { fill: "#A45B46", text_light: "#7A3E2E", text_dark: "#D69A86" }
    L6_create: { fill: "#344C67", text_light: "#344C67", text_dark: "#9FB8D4" }
  quota_bars:
    task: { light: "#3F6B2F", dark: "#8FB4A7" }
    ops: { light: "#8A6200", dark: "#D8C784" }
    adjust: { light: "#B4632A", dark: "#E2A46E" }
    generate: { light: "#344C67", dark: "#9FB8D4" }

typography:
  web_fonts: false # 严禁引入 next/font 或外部 woff2
  families:
    sans: '"PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", "Source Han Sans SC", "Hiragino Sans GB", system-ui, sans-serif'
    mono: '"JetBrains Mono", ui-monospace, "SFMono-Regular", "Cascadia Mono", "Segoe UI Mono", Menlo, Consolas, monospace'
    chromatic_serif: 'Georgia, "Noto Serif SC", "Songti SC", "SimSun", serif'
  scale_px:
    2xs: 9.5
    micro: 10
    caption: 11
    body_sm: 12
    body: 13         # 默认正文
    body_lg: 15      # 大正文 / 输入框文字
    title_sm: 17     # 卡标题 / 弹窗标题
    title: 19        # 面板标题
    title_lg: 24     # 大标题 / 关键数值
    display_sm: 28   # 展示数值
    display: 40      # 展示标题
    display_lg: 48   # 大展示标题
  mobile_input_min_px: 16 # <=640px 强制 16px 防 iOS 缩放

radius_px:
  chip_sm: 4         # rounded-chip-sm
  tag: 6             # rounded-tag (Tag、CheckBox)
  tile: 8            # rounded-tile (快捷键徽标、icon-xs)
  icon: 10           # rounded-icon (顶栏操作钮与图标按钮统一目标值，已确认；代码现状见 audit.md A1/B1)
  field: 12          # rounded-field (Input、app Button、Modal 关闭钮)
  card: 16           # rounded-card (Card、Stat)
  popover: 20        # rounded-popover (Modal、浮层)
  pill: 999          # rounded-pill (主/次 Button、Chip、Badge、Toaster)

spacing:
  base_unit_px: 4
  allowed_tailwind_steps: [0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24]
  allowed_px: [2, 4, 6, 8, 10, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96]

elevation:
  strategy: "border-first" # 卡片靠底色差 + 1px 描边分层，几乎无阴影
  shadows_light:
    sm: "0 1px 2px rgba(17, 17, 17, 0.04)"
    md: "0 14px 30px -16px rgba(17, 17, 17, 0.28)"
    lg: "0 40px 90px -40px rgba(17, 17, 17, 0.34)"
    float: "0 60px 120px -30px rgba(14, 13, 11, 0.60)"

motion:
  duration_ms: { fast: 120, normal: 200, slow: 300 }
  ease_out: "cubic-bezier(0.16, 1, 0.3, 1)"
  reduced_motion: "强制降级至 0.001s"

components:
  button_height_px: { xs: 30, sm: 38, default: 44, lg: 56, icon_xs: 24, icon_sm: 32, icon: 40, icon_lg: 44 }
  input_height_px: { default: 44, lg: 56, search_field: 40 }
  card_padding_px: { sm: 16, default: 24 }
  checkbox_px: 20
  icon:
    library: "lucide-react"
    stroke_width: 2
    sizes_px: [12, 14, 16, 20, 24, 32, 48]
  layout:
    landing_max_width_px: 1200
    landing_gutter_px: { mobile: 22, desktop: 40 } # <680px vs >=680px
    app_top_nav_height_px: { mobile: 60, desktop: 76 } # <768px vs >=768px
    app_mobile_tabbar_height_px: 56 # + env(safe-area-inset-bottom)
    app_today_left_col_px: { lg: 340, "2xl": 360 }
    app_right_panel_px: { expanded: 350, collapsed: 36 }
    breakpoints_px: { sm: 640, landing_sm: 680, md: 768, lg: 1024, landing_lg: 1180, xl: 1280, "2xl": 1536 }
  z_index:
    mobile_tabbar: 50
    modal_layers: { newTask: 100, drawer: 150, detail: 200, confirm: 300, ritual: 350, danger: 360, milestone: 400 }
    onboarding_tour: [500, 502]
    toaster: 9999
---

# DESIGN.md — 拾级 Gradus 设计事实源（`draft`）

> **文档状态**：`draft`（基于 `doc/design-md` 分支现状审计起草，待人工确认后转正）。
> 审计明细见 [`docs/design/audit.md`](./docs/design/audit.md)，目录约定见 [`docs/design/README.md`](./docs/design/README.md)。
>
> **四类标注说明**：
> - `observed`：代码与样式真源中直接观察到的事实
> - `inferred`：基于多处代码与历史规范归纳出的设计意图，**需人工确认**
> - `proposed`：针对现状漂移提出的统一建议，当前代码尚未全部对齐
> - `omitted`：未覆盖或尚未拍板的页面、状态与参数

---

## 1. 设计定位与冲突优先级

### 1.1 视觉方向（已确认 · 原 `inferred`）

拾级（Gradus）面向自主学习者，视觉基调是**「暖纸书卷 + 时间色谱 + 墨色克制」**：
- 以暖奶油纸底（`#F5F2EA`）与墨色正文（`#111111`）构建安静的阅读与规划工作面，深色模式对位为暖炭纸面（`#12100D`），避免纯白刺眼与纯黑死板（`observed`）。
- 信息分层依赖**纸面灰度差 + 1px 细描边**，而非重投影或大面积渐变（`observed`）。
- 彩色严格克制：
  - **朱红（`--error`）** 承担暖纸底上的品牌与文本强调（品牌台阶顶点、标题句点、导航激活态、落地页关键高亮）（`observed`）。
  - **点缀黄（`--accent`）** 只用于「进行中状态」、全局键盘焦点环（`outline-accent`）、强调统计卡与深色带内唯一强调 CTA（`observed`）。
  - **六色时间色谱（`BLOOM_CHROMATIC`）** 只表达 L1→L6 认知层级与计划序列，不挪作装饰色或常规状态色（`observed`）。

### 1.2 冲突裁决优先级（已确认 · 硬规则）

当设计决策发生冲突时，严格按以下顺序让步：

1. **任务完成 / 信息准确**：用户能否快速看懂今天要学什么、当前进度、层级与操作结果，永远优先于视觉修饰。
2. **可访问性**：文本对比度（≥ 4.5:1）、键盘焦点环可见（`outline-accent`）、语义标签与中文无障碍名称、移动端输入 ≥ 16px 与触控安全区不得妥协。
3. **空间层级不溢出**：小屏不产生页面级横向滚动（容器内有意横向轨道如甘特图除外），数字区不截断，浮层不互相穿模（遵守 z-index 阶梯）。
4. **品牌一致**：使用语义 Token、`src/components/ui/` 原语与既定视觉语言，不另起炉灶。
5. **局部动效**：动效仅用于状态反馈与空间连续性，遵循 `prefers-reduced-motion`，绝不阻碍操作。

---

## 2. 空间、色彩与排版层级

### 2.1 表面与层次（`observed`）

- **底层画布**：`bg-cream`（`--cream`）承载页面底面。
- **抬升容器**：`bg-card` + `border-bd-card` 用于白卡、弹层与核心面板；`bg-cream-light` + `border-bd-field` 用于输入框、建议芯片与次级软卡。
- **深色带收口（已确认）**：`bg-band-dark` + `text-on-dark` + `border-bd-dark` **仅限落地页深色段（隐私段/页脚）、全局 `Toaster` 与任务详情深底 `AiPill`**；应用内 AI 右栏（`RightPanel`）统一采用暖纸底（`bg-cream` + `text-ink`），不再使用深色带。
- **卡片禁止深嵌套（已确认 · 硬规则）**：`Card` 最多嵌套 2 层，禁止「卡片套卡片再套阴影」制造伪层次。

### 2.2 字体与字号层级（`observed`）

| 层级 | 字体栈 | 字号档位 | 典型场景 |
|---|---|---|---|
| 展示 / 页面标题 | `.font-chromatic`（书卷衬线） | `text-title-lg`（24）~ `text-display-lg`（48） | 落地页 Hero / 章节标题、App 视图标题、品牌字标 |
| 卡片 / 弹窗标题 | `font-sans`（加粗） | `text-title-sm`（17）~ `text-title`（19） | `CardTitle`、`Modal` 页头、面板标题 |
| 正文与输入 | `font-sans` | `text-body`（13 默认）/ `text-body-lg`（15） | 任务条目、说明段落、输入框正文 |
| 辅助与元信息 | `font-sans` 或 `font-mono` | `text-body-sm`（12）/ `text-caption`（11） | 列表 meta、标签、日期、时长 |
| 极小标识 | `font-mono` | `text-micro`（10）/ `text-2xs`（9.5） | 状态徽章、快捷键徽标、计数角标 |

> 约束（`observed`）：`font-mono` 只用于数字、日期、代码、层级编号与英文标识，**禁止用于中文正文**；全站**禁止引入网络字体**，确保首屏零 woff2 请求。

### 2.3 布局结构（`observed`）

- **落地页（`/`）**：整页滚动（`.lp`），章节以 `Band` 在 `cream` / `cream-light` / `band-dark` 间交替，版心 `min(1200px, 100% - 80px)`（`<680px` 为 `calc(100% - 44px)`），`1180px` 以上分栏。
- **App 工作区（`/app`）**：外层 `body` 锁定高度，主内容区内部滚动。
  - `≥768px`：顶部横向导航 `TopNav`（`76px`）承接五视图切换与全部全局入口。
  - `<768px`：顶部仅保留品牌与右侧紧凑动作（`60px`），底部固定 `MobileTabBar`（`56px + safe-area-bottom`）。
  - `>1024px`：右侧固定可折叠 `RightPanel`（`350px` / `36px`）；`≤1024px` 转为右下悬浮入口 + `82vh` 底部抽屉（`drawer` 层）。

---

## 3. 核心组件与状态契约

> 所有 UI 原语必须从 `@/components/ui/<file>` 深路径具名导入，禁止 barrel 导入或页面内自造同类原语（`observed`）。

| 组件 | 适用场景（`observed`） | 必须具备的状态（`observed` / `inferred`） | 关键约束 |
|---|---|---|---|
| `Button` / `IconButton` | 一切可点击动作：`default`（落地页主 CTA，墨底药丸）、`app`（应用内主操作，12px 方圆）、`outline`/`secondary`（次操作）、`ghost`（轻量操作）、`destructive`（危险操作）、`accent`（深色带内唯一强调 CTA）；顶栏操作钮与图标按钮统一 **`10px`（`rounded-icon`）**（已确认；现状代码待对齐，见 `audit.md` A1/B1） | `default` / `hover` / `active`（下沉 1px）/ `focus-visible`（点缀黄 2px 外环）/ `disabled`（50% 透明） | 米白浅底禁用 `accent` 黄按钮；同屏 `accent` 按钮最多 1 枚；深色模式下禁止使用 `hover:bg-black`（`proposed` 修复现状 A3） |
| `Card` | 面板与信息块（`base` / `soft` / `dark`，`default p-6` / `sm p-4`） | 静态 / 可点击卡需有 `border-bd-check` 或 `border-ink` 悬停反馈 | 禁止额外叠加自定义大阴影；禁止嵌套超过两层 |
| `Input` / `Textarea` / `SearchField` | 表单输入、目标输入、搜索栏（`default 44px` / `lg 56px`） | `default` / `placeholder` / `focus`（墨边 + 点缀黄外环）/ `invalid`（`--error` 或 `--error-on-dark`）/ `disabled` / `onDark` | 错误态只走 `invalid` prop，不手写红边框；深色带输入必须用 `onDark` |
| `Modal` / `ConfirmDialog` | 一切浮层与破坏性二次确认 | `open` / `busy`（锁定 ESC、遮罩点击与关闭钮）/ `placement="center" \| "bottom"` | 严格走 7 层 `layer`（100→400），禁止手写 `fixed` 浮层或 `window.confirm` |
| `CheckBox` / `Badge` / 甘特条 | 任务与子任务状态表达 | 统一三态：`todo`（描边）/ `live`（点缀黄）/ `done`（墨底） | 状态色与时间色谱严格分离，不混用 |
| `ChromaticTrack` / `ChromaticTag` | L1→L6 认知层级标记与六段色轨 | 层级 1–6，文字色随 `.dark` 自动切换 `--bloom-text-1..6` | 仅用于暖纸底的层级/序列标识，不用于深色带或成功/错误态 |
| `Toaster` / `AiPill` | 全局操作反馈 / AI 流水线状态浮标 | `Toaster` 固定底部居中深药丸；`AiPill` 支持 `dark` 与 `chromatic` 两档 | 普通提示只用 `sonner` `toast()`，不借用 `AiPill` |
| 图标（`lucide-react`） | 一切 UI 图标 | 统一 `strokeWidth={2}`，尺寸取 `12/14/16/20/24/32/48` | 禁止新建通用 `Icon` 封装层，禁止越界尺寸如 `13px`/`15px` |

---

## 4. 交互与界面语言规则

1. **中文优先与克制文案（`observed`）**：
   - 中文界面的按钮、状态、单位、提示与 `aria-label` 一律使用中文；任务标题、描述、标签和外部资源保留用户原文。
   - **中文模式省略页头与弹窗中的装饰性眉题（Eyebrow）和解释性副标题**，只保留表单约束、操作说明与真实反馈（`Modal` 与 `GradusLogo` 已内置 `useChinese()` 判断）。
   - 落地页仅输出中文；App 内部保留用户显式切换的英文模式。
2. **焦点与键盘（`observed` / `inferred`）**：
   - 全局焦点环统一使用点缀黄 `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent`。
   - 弹层打开时锁定焦点并支持 `ESC` 关闭（`busy` 态除外）；破坏性操作必须走 `ConfirmDialog`（`destructive` 默认落 `danger` 层 360，压过 AI 流水线遮罩）。
3. **空态、加载态与错误态（已确认 · 硬规则）**：
   - 所有列表与面板必须具备真实加载骨架/空态/错误重试态；失效或待复检的外部学习资源链接不可直接打开。
4. **动效克制（`observed`）**：
   - 仅使用注册时长（120 / 200 / 300ms）与既有关键帧；尊重 `@media (prefers-reduced-motion: reduce)`。

---

## 5. 禁止事项（反模式与去「AI 味」红线）

以下做法视为**直接不合格**（结合 `rules.md` `observed` 与去 AI 味原则 `proposed`）：

- **禁止「AI 味」装饰噪声**：
  - 禁止在中文界面堆砌无意义的英文大写小标签（如 `TODAY` / `FEATURES` / `AI POWERED`）、解释性废话副标题或空洞口号。
  - 禁止卡片套卡片套多层投影、无依据的紫蓝/霓虹渐变、无意义的装饰 Emoji。
  - 禁止展示假数据指标、写死百分比或虚构「99.9% 提升」类营销数字。
- **禁止破坏 Token 与主题安全**：
  - 禁止在组件中写裸 `#hex`、`rgb()/rgba()` 或 Tailwind 默认色类（`bg-white`、`text-black`、`bg-slate-*`、`bg-blue-*` 等）；`bg-white` 在暗色模式会直接漏出白块。
  - 禁止新增裸字号（`text-[13px]`、`text-sm`/`text-xs` 等）、档位外间距（`p-[13px]`、`py-3.5`）与裸圆角（`rounded-[10px]`）。
  - 禁止在暖纸浅底使用 `Button variant="accent"` 黄按钮或在浅底使用黄色正文（对比度不达标）。
- **禁止绕过原语与层级**：
  - 禁止在 `src/components/ui/` 之外自造一次性 `*Button` / `*Pill` / `fixed` 弹层。
  - 禁止在 `globals.css` 或 `layout.tsx` 重新引入网络字体。
  - 禁止在生产或新页面中忽略 `scripts/ds-check/ui-adoption-map.json` 登记。

---

## 6. 验收标准

### 6.1 自动化门禁（`observed`）

任何 UI 改动完成后，必须运行并满足：
- `bun run ds:tokens`：不得新增超基线的裸色/裸字号/档位外间距/裸圆角违规。
- `bun run ds:imports`：exit 0，无非法导入或未豁免私有原语。
- `bun run ds:vars`：无新增未注册 CSS 变量。
- `bun run ds:ui`：新增页面已登记采用表，无「无 UI 原语页面」。
- `bun run lint`：通过 `gradus/icon-stroke`（统一 `strokeWidth={2}`）与 ESLint 检查。
- `bun run test`：通过 `src/lib/design-token-parity.test.ts`（确保 `globals.css` / `design-tokens.ts` / `theme-config.ts` 一致）。

### 6.2 视觉与交互人工验收（`inferred` / `proposed`）

- **明暗双档实测**：奶油本色（浅色）与墨黑暗面（`.dark`）下均无白块漏出、无 hover 反色刺眼、无对比度不足。
- **响应式不溢出**：覆盖 `360 / 390 / 768 / 1024 / 1280 / 1440px`，`documentElement.scrollWidth <= innerWidth`（容器内横向轨道除外），底部不与 `MobileTabBar` 或悬浮 AI 按钮重叠。
- **去 AI 味自检**：无多余英文眉题、无解释性废话副标题、无嵌套卡片、无假数据。

---

## 7. `omitted`（未确认项与待补齐清单）

> 以下 4 项核心视觉决策已于 2026-12-15 确认并写入正文，不再列为 `omitted`：
> 1. 视觉方向：暖纸书卷 + 时间色谱 + 墨色克制；
> 2. 顶栏与图标按钮圆角：统一收敛为 **`10px`（`rounded-icon`）**，取消顶栏 `0px` 直角特例（现状代码差异留待后续代码分支修复，见 `audit.md` A1/B1）；
> 3. 深色带口径：应用内 AI 右栏以暖纸底为准，`bg-band-dark` 收口为仅限落地页深色段、全局 `Toaster` 与任务详情深底 `AiPill`；
> 4. 硬规则：卡片最多嵌套 2 层、列表/面板强制具备骨架/空态/错误重试态、冲突优先级按 §1.2 执行。

以下页面、状态与参数本次仍**未覆盖或未实测**，保留为 `omitted`：

1. **应用内常规文本按钮是否全面弃用药丸角（`omitted` · 对应审计 B1）**：
   - 已确定图标按钮与顶栏按钮统一 `10px`（`rounded-icon`），常规输入框与 `variant="app"` 保持 `12px`（`rounded-field`）；应用内次要文本按钮（`sm`/`xs`）继续沿用 `pill` 还是统一为 `12px` 待定。
2. **暗色模式实机对比度与浏览器探针（`omitted`）**：
   - 因工作树未安装 `playwright-core`，未实测 `audit:tokens` / `audit:design` / `audit:parity` / `audit:modals`；真机与暗色模式截图对比度尚未复核。
3. **管理后台与边缘路由规范覆盖（`omitted`）**：
   - `/admin`、`/admin/courses`、`/admin/providers`、`/admin/usage`、`/admin/users`、`/payment/return`、`/privacy`、`/terms`、`/certificate/[code]` 的表格、筛选条、空态与错误态未逐页展开审计。
4. **分享海报与邮件模板的 Token 边界（`omitted`）**：
   - `certificate-card-body.tsx`、`weekly-report-card-body.tsx`（固定浅色纸张导出图片）与 `src/lib/email/mailer.ts`（HTML 邮件内联样式）是否正式豁免于 `ds:tokens` 体系，待确认。
5. **`hairline` 1.5px 描边去留（`omitted` · 对应审计 B6）**：
   - `globals.css` 注释已确认浏览器实测退回 1px，待确认是改为标准 `1px` / `2px` 还是排查覆盖源。

---

## 8. 专项子模块挂载（1+7 体系）与三行 Agent 速查卡

> **文档即事实源（`proposed`）**：演进路径为 `seed → draft → verified`。凡涉及视觉风格、布局或交互调整，**先更新本文件及对应子模块，再由 Agent 按最新规范同步代码**。

按需挂载 7 份专项子文档：
- 色卡：`@docs/design/palette.md` · 版式：`@docs/design/layout.md` · 组件：`@docs/design/components.md` · 图标：`@docs/design/icons.md`
- 动效：`@docs/design/motion.md` · 交互：`@docs/design/interaction.md` · 三维：`@docs/design/3d.md`（当前 `not-applicable`）

### 三行 Agent 速查卡
1. **视觉与取色**：奶油纸 `#F5F2EA`（深 `#12100D`）+ 墨字 `#111111`（深 `#F3EEE3`）+ 朱红强调 `#A8331B` + 点缀黄 `#F5C518`（仅进行中/焦点环/强调统计卡/深带 CTA），零网络字体，严禁裸色值与 `bg-white`/`hover:bg-black`。
2. **圆角与原语**：卡片 16px（最多嵌套 2 层）、输入框/App 主钮 12px、顶栏与图标钮统一 **10px**、药丸 999px；原语仅从 `@/components/ui/<file>` 深路径导入，图标仅用 `lucide-react` `strokeWidth={2}`。
3. **优先级与去 AI 味**：`任务完成/信息准确 > 可访问性 > 空间层级不溢出 > 品牌一致 > 局部动效`；中文模式禁装饰英文眉题/废话副标题/假数据，列表必带加载/空/错误重试态。
