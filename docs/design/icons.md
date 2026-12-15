---
module: icons
title: "图标与品牌标识专项规范"
parent: "../../DESIGN.md"
status: draft
updated: "2026-12-15"
source_of_truth:
  - "docs/design-system/icons-and-component-map.md"
  - "src/components/layout/nav-items.ts"
  - "src/components/ui/gradus-logo.tsx"
  - "scripts/eslint-rules/icon-stroke.mjs"
library: "lucide-react"
stroke_width: 2
allowed_sizes_px: [12, 14, 16, 20, 24, 32, 48]
omitted:
  - "管理后台新增业务语义图标的完整映射表"
---

# 图标与品牌标识专项规范（`icons.md`）

> 隶属 [`DESIGN.md`](../../DESIGN.md)「1+7 模板体系」之**图标专项**。

## 1. 图标统一契约（`observed`）

- **唯一图标库**：直接从 `lucide-react` 具名导入（如 `import { Search } from "lucide-react"`），**禁止建设通用 `<Icon>` 封装层**。
- **描边硬规则**：全站 UI 图标统一 `strokeWidth={2}`（`viewBox="0 0 24 24"`，圆角端点），由 ESLint 规则 `gradus/icon-stroke` 自动拦截。
- **颜色继承**：一律走 `currentColor`，由父容器语义 Token 控制颜色，禁止给图标写裸色或默认调色板色。
- **无障碍**：
  - 装饰性图标或紧邻文字的图标必须带 `aria-hidden="true"`。
  - 纯图标按钮（`IconButton` / `Button size="icon*"`）必须提供中文 `aria-label`。
- **加载态**：统一使用 `Loader2` + `motion-safe:animate-spin`（`AiPill` 的 CSS 圆环加载圈除外）。

## 2. 尺寸档位表（`observed`）

只允许以下 **7 档尺寸**，禁止出现 `13px`、`15px` 等档位外数值（现状越界处已记入 `audit.md` §3.4）：

| 档位 | 像素 | 适用场景 |
|---|---:|---|
| `xs` | 12px | `Tag`、紧凑 `Badge`、`CheckBox` / `CheckMark` 内勾 |
| `sm` | 14px | `Button size="sm"`、`Chip`、列表行尾操作、成长等级 |
| `md` | 16px | 默认 `Button`、`IconButton`、`SearchField`、`Modal` 关闭钮、`Toaster` |
| `lg` | 20px | 导航图标（`MobileTabBar`）、卡片头图标、页头操作 |
| `xl` | 24px | 空状态图标、功能说明卡、结果页 |
| `2xl` | 32px / 48px | 空状态主视觉、通关/庆祝弹窗 |

## 3. 高频语义映射（`observed`）

> 导航图标真源位于 `src/components/layout/nav-items.ts`（`NAV_ITEMS`），主导航、移动端 TabBar 与命令面板必须共用，不得各自手写。

| 语义 | Lucide 图标 | 语义 | Lucide 图标 |
|---|---|---|---|
| 今日路线 | `CalendarDays` | 搜索 / 命令 | `Search` |
| 任务色谱 | `ListTodo` | 通知 | `Bell` |
| 拾级天梯 | `TrendingUp` | 完成 | `Check` |
| 接续排期 | `Clock` | 关闭 | `X` |
| 日历 | `CalendarRange` | 外链 | `ExternalLink` |
| 新建 | `Plus` | 标签 | `Tag` |
| AI 能力 | `Sparkles` | 会员 | `Crown` |
| 警告 | `TriangleAlert` | 内联错误 / Toast 错误 | `CircleAlert` / `OctagonX` |

## 4. 品牌标识与数据图形例外（`observed`）

- **`GradusLogo`（`src/components/ui/gradus-logo.tsx`）**：全站唯一品牌定义——三级竖条台阶（高度比 `8 : 17 : 26`），下两级墨色（深底反白 `T.onDark`）、顶点朱红（`T.error`），可选搭配 `.font-chromatic` 衬线「拾级」字标（中文模式隐藏英文 `GRADUS`）。**禁止在别处重画台阶**。
- **缓存版本约束**：修改 `layout.tsx` / `manifest.ts` 图标 SVG 时，必须同步递增 `?v=brand-vN` 缓存键。
- **`ChromaticTrack` / `ChromaticTag`**：属于认知层级数据图形，不使用 Lucide 图标，也不要重复叠放装饰图标。

## 5. 禁令与验收

- 禁止在 UI 中用 Emoji 替代功能图标（去 AI 味红线）。
- 禁止给图标加渐变、滤镜、位图或 `<text>`。
- 验收命令：`bun run lint`（`gradus/icon-stroke` 零报错）+ 人工核对无档位外 `size`。
