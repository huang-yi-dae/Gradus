---
module: palette
title: "色卡专项规范"
parent: "../../DESIGN.md"
status: draft
updated: "2026-12-15"
source_of_truth:
  - "src/app/globals.css"
  - "src/lib/design-tokens.ts"
  - "src/lib/theme-config.ts"
themes: ["cream (light)", "ink (dark)"]
omitted:
  - "真机与暗色模式全页面对比度截图实测（缺 playwright-core）"
  - "分享海报静态纸张与邮件 HTML 模板是否纳入站内 Token 体系"
---

# 色卡专项规范（`palette.md`）

> 隶属 [`DESIGN.md`](../../DESIGN.md)「1+7 模板体系」之**色卡专项**。原则：**先改规范，再改代码**。

## 1. 色彩哲学与两档外观（已确认 · `observed`）

- 拾级仅有两档外观：**奶油本色（`:root`）** 与 **墨黑暗面（`.dark`）**；历史 `forest / ocean / rose` 已下线（`observed`）。
- 视觉重心是「暖纸 + 墨字」，**彩色严格克制**：
  - **朱红（`--error`）**：暖纸底上的品牌与文本强调（`GradusLogo` 顶点台阶、`Heading` 句点、顶栏激活下划线、落地页核心高亮）（`observed`）。
  - **点缀黄（`--accent`）**：仅限 4 类场景——进行中状态（`live`）、全局焦点环（`outline-accent`）、强调统计卡（`Stat tone="accent"`）、深色带内唯一强调 CTA（同屏最多 1 枚）（`observed`）。
  - **六色时间色谱（`BLOOM_CHROMATIC`）**：只表达 L1→L6 认知层级与计划序列，不作状态色或装饰色（`observed`）。
  - **深色带（`--dark` / `bg-band-dark`）**：已确认收口为**仅限落地页深色段（隐私段/页脚）、全局 `Toaster` 与任务详情深底 `AiPill`**；应用内 AI 右栏统一用暖纸底（已确认）。

## 2. 品牌面与状态色对照表（`observed`）

| 语义角色 | CSS 变量 | 奶油本色（`:root`） | 墨黑暗面（`.dark`） | Tailwind 类 |
|---|---|---|---|---|
| 全局纸面底色 | `--cream` | `#F5F2EA` | `#12100D` | `bg-cream` / `bg-background` |
| 抬升面（输入框 / soft 卡） | `--cream-light` | `#FAF8F3` | `#1C1915` | `bg-cream-light` |
| 卡片与弹层底面 | `--card` | `#FFFFFF` | `#1C1915` | `bg-card` |
| 深色带底面 | `--dark` | `#0E0D0B` | `#0B0A08` | `bg-band-dark` |
| 主文字 / 选中底 | `--ink` | `#111111` | `#F3EEE3` | `text-ink` / `bg-ink` |
| 次级 / 三级文字 | `--text-2` / `--text-3` | `#5E5B53` / `#6E6B62` | `rgba(243,238,227,.74 / .56)` | `text-text-2` / `text-text-3` |
| 深底主 / 次 / 弱文字 | `--on-dark` / `-2` / `-3` | `#F5F2EA` / `.72` / `.58` | `#F3EEE3` / `.74` / `.52` | `text-on-dark*` |
| 卡片 / 输入 / 复选 / 深带描边 | `--bd-card` / `field` / `check` / `dark` | `#E6E1D3` / `#E1DCCF` / `#C9C3B2` / `#2B2924` | `#332E26` / `#3A342B` / `#4A4338` / `#241F19` | `border-bd-*` |
| 点缀黄 / 深黄 / 亮黄 / 可读黄字 | `--accent` / `deep` / `bright` / `ink` | `#F5C518` / `#E3B40F` / `#FFD740` / `#7A5F00` | `#F5C518` / `#FFD740` / `#FFD740` / `#F0D06A` | `bg-accent` / `text-accent-ink` |
| 成功 / 警示 / 错误（暖底强调） | `--success` / `--warning` / `--error` | `#3F6B2F` / `#8A6200` / `#A8331B` | `#8FB4A7` / `#D8C784` / `#E4795E` | `text-success` / `warning` / `error` |
| 深底校验失败色 | `--error-on-dark` | `#E06C4A` | `#F0856A` | `text-error-on-dark` |
| 甘特已完成条 | `--gantt-done` | `#D8D3C4` | `#4A433A` | `bg-gantt-done` |

## 3. 时间色谱与会员用量（`observed`）

### 3.1 六级认知 · 时间色谱（`BLOOM_CHROMATIC`，色块不随主题换装，文字随 `.dark` 切换）

| 层级 | 色块（装饰/色轨） | 浅色文字（`--bloom-text-*`） | 深色文字（`--bloom-text-*`） | WCAG 对比度 |
|---|---|---|---|---|
| L1 识记（青苔绿） | `#789888` | `#456357` | `#A9C1B7` | 浅 ≥5.91 / 深 ≥9.56 |
| L2 理解（金） | `#B8A65D` | `#6E5B16` | `#D8C784` | 浅 ≥5.92 / 深 ≥10.80 |
| L3 应用（赭） | `#CC8438` | `#8A4A18` | `#E2A46E` | 浅 ≥6.11 / 深 ≥8.49 |
| L4 分析（朱砂） | `#D84C32` | `#A8331B` | `#F08A70` | 浅 ≥5.95 / 深 ≥7.45 |
| L5 评估（赭红） | `#A45B46` | `#7A3E2E` | `#D69A86` | 浅 ≥7.34 / 深 ≥7.67 |
| L6 创造（靛） | `#344C67` | `#344C67` | `#9FB8D4` | 浅 ≥7.90 / 深 ≥8.94 |

### 3.2 会员中心用量四色（`bg-quota-*` / `text-quota-*`）

- 任务容量 `--quota-task`：`#3F6B2F`（深 `#8FB4A7`）
- 今日操作 `--quota-ops`：`#8A6200`（深 `#D8C784`）
- 提示词微调 `--quota-adjust`：`#B4632A`（深 `#E2A46E`）
- 规划生成 `--quota-generate`：`#344C67`（深 `#9FB8D4`）

## 4. 取色优先级与红线禁令

- **取色优先级（`observed`）**：Tailwind 语义类（`bg-card`）> `var(--token)` > `T.*`（仅 canvas/SVG/内联 style，且必须带与浅色一致的 SSR fallback）。
- **禁止（`observed` / `proposed`）**：
  - 禁止裸 `#hex`、`rgb()/rgba()`、Tailwind 默认调色板（`bg-white`、`text-black`、`bg-slate-*`、`bg-blue-*` 等）。
  - 禁止在暖纸浅底使用 `bg-accent` 主按钮或黄色正文。
  - 禁止在深色模式下保留 `hover:bg-black` 或 `border-white`（现状债务见 `audit.md` A3）。
  - 禁止用无依据的紫蓝/霓虹渐变或把时间色谱挪作成功/警告/错误状态色。

## 5. 验收检查

- `bun run ds:tokens`（色值违规不超基线）、`bun run audit:colors`、`bun test src/lib/design-token-parity.test.ts`。
- 切换 `.dark` 逐屏检查：无白色漏块、无 hover 突黑、黄柔底文字均走 `--accent-ink`。
