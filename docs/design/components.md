---
module: components
title: "核心组件专项规范"
parent: "../../DESIGN.md"
status: draft
updated: "2026-12-15"
source_of_truth:
  - "src/components/ui/"
  - "docs/design-system/design-system.md"
primitive_count: 17
omitted:
  - "应用内次要文本按钮（sm/xs）是否从 pill 统一为 12px"
  - "管理后台表格、筛选条等复合业务组件规范"
---

# 核心组件专项规范（`components.md`）

> 隶属 [`DESIGN.md`](../../DESIGN.md)「1+7 模板体系」之**组件专项**。
> 导入硬边界（`observed`）：一切 UI 原语**只能**从 `@/components/ui/<file>` 深路径具名导入，严禁 `ui/index.ts` barrel 导入或在业务目录自造一次性 `*Button` / `*Pill` / `fixed` 弹层。

## 1. 17 个现有 UI 原语速查（`observed`）

| 文件 | 导出 | 核心用途 |
|---|---|---|
| `button.tsx` | `Button`、`buttonVariants` | 全站按钮（10 变体 × 9 尺寸，基于 `@base-ui/react/button`） |
| `icon-button.tsx` | `IconButton`、`Avatar` | 纯图标按钮 / 圆形头像（支持 `src` 图片或首字） |
| `card.tsx` | `Card` 及 `Header/Title/Description/Action/Content/Footer` | 白卡 / 软卡 / 深底卡容器 |
| `stat.tsx` | `Stat`、`StatRow` | 单指标统计卡与 2/4 列统计行 |
| `input.tsx` | `Input`、`Textarea`、`SearchField` | 单行输入、多行文本域、带图标/快捷键槽搜索框 |
| `badge.tsx` | `Badge`、`Tag` | 三态任务徽章（`live/done/plan`）/ 等宽中性小标签 |
| `chip.tsx` | `Chip`、`ChipRow` | 可选中筛选/建议芯片与横向容器 |
| `check-box.tsx` | `CheckBox`、`CheckMark` | 三态复选框与圆形序号标记 |
| `modal.tsx` | `Modal` | 7 层 Portal 弹层（`center` / `bottom`、`busy` 锁） |
| `confirm-dialog.tsx` | `ConfirmDialog` | 确认与危险二次确认弹窗 |
| `heading.tsx` | `Heading` | `hero/sec/sub/page` 衬线标题 + 朱红 `accentDot` |
| `eyebrow.tsx` | `Eyebrow`、`Mono` | 等宽眉题与行内等宽数值/meta |
| `ai-pill.tsx` | `AiPill` | AI 流水线状态浮标（`dark` / `chromatic`） |
| `gradus-logo.tsx` | `GradusLogo` | 全站唯一三级台阶品牌标识 |
| `chromatic-track.tsx` | `ChromaticTrack` | L1→L6 六段认知色谱色轨 |
| `chromatic-tag.tsx` | `ChromaticTag` | 色块 + 层级名认知标签 |
| `sonner.tsx` | `Toaster` | 底部居中深色药丸全局 Toast |

## 2. 高频组件状态与尺寸契约

### 2.1 `Button` 与 `IconButton`
- **尺寸（`observed`）**：`xs` 30px / `sm` 38px / `default` 44px / `lg` 56px；图标尺寸 `icon-xs` 24px / `icon-sm` 32px / `icon` 40px / `icon-lg` 44px。
- **圆角（已确认目标 + `observed` 现状）**：
  - 落地页主/次 CTA（`default` / `outline`）：`rounded-pill`（999px）。
  - App 内主操作（`variant="app"`、`lg`）：`rounded-field`（12px）。
  - **顶栏操作钮与图标按钮**：已确认统一收敛为 **`10px`（`rounded-icon`）**，取消 `TopNav` 中的 `0px` 直角覆写（现状代码差异待后续分支修复，见 `audit.md` A1/B1）。
- **状态矩阵**：
  - `default` → `hover`（语义加深/描边转墨，**禁止在深色模式下 `hover:bg-black`**）→ `active`（`translate-y-px`）→ `focus-visible`（`outline-2 outline-offset-2 outline-accent`）→ `disabled`（`opacity-50 pointer-events-none`）。
- **禁令**：暖纸浅底禁用 `variant="accent"` 黄按钮；深色带内 `accent` 同屏最多 1 枚；`IconButton` 禁止塞文字。

### 2.2 `Card` 与 `Stat`
- **变体（`observed`）**：`tone="base"`（白卡 `bd-card`）/ `soft`（`cream-light` `bd-field`）/ `dark`（`band-dark` `bd-dark`，仅限深色带场景）；`size="default"`（`p-6`）/ `sm`（`p-4`）。
- **规则（已确认）**：最多嵌套 **2 层**；靠底色差与 1px 描边分层，禁止手写大投影；`Stat tone="accent"` 仅用于核心强调指标卡。

### 2.3 `Input` / `Textarea` / `SearchField`
- **尺寸（`observed`）**：`default` 44px（`h-11`）、`lg` 56px（`h-14`）、`SearchField` 40px（`h-10`），统一 `rounded-field`（12px）。
- **状态**：`default`（`bg-cream-light border-bd-field`）→ `focus`（`border-ink bg-popover` + 点缀黄 3px 外环）→ `invalid`（`border-error` / 深底 `border-error-on-dark`，同时设置 `aria-invalid`）→ `disabled`（`opacity-50 cursor-not-allowed`）。
- **禁令**：深色带输入必须用 `onDark` prop，禁止外部手写 className 覆盖；错误态必须走 `invalid` prop。

### 2.4 `Modal` 与 `ConfirmDialog`
- **形态（`observed`）**：`placement="center"`（居中白弹层，`rounded-popover` 20px，默认宽 720px）/ `bottom`（移动端底部抽屉，`rounded-t-popover`）；遮罩 `bg-ink/45 backdrop-blur-[2px]`。
- **状态**：`busy=true` 时屏蔽 ESC、遮罩点击并禁用关闭钮；中文模式自动隐藏 `eyebrow`。
- **禁令**：破坏性操作必须走 `ConfirmDialog`（`destructive=true` 落 `danger` 层 360），严禁 `window.confirm`。

### 2.5 任务三态语言（`CheckBox` / `Badge` / 甘特条）
- `todo` / `plan`：浅底 + 描边（`bd-check` / `bd-field`）
- `live`（进行中）：点缀黄（`accent` / `accent-soft` + `accent-ink`）
- `done`（已完成）：墨底奶油字（`bg-ink text-cream`）或甘特灰（`--gantt-done`）

## 3. 已知组件债务跟踪（见 `audit.md`）

- 现状待后续代码分支统一项：`Button`/`Chip` 暗色 `hover:bg-black`、`IconButton` `border-white`、`TopNav` 直角与裸新建钮、`Input onDark` 缺聚焦阴影、`CardContent` 负边距、`Modal` 裸关闭钮、`user-admin.tsx` `StatusPill` 与 `purchase-credits-button.tsx` 导入回归。
