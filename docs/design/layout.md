---
module: layout
title: "版式与空间层级专项规范"
parent: "../../DESIGN.md"
status: draft
updated: "2026-12-15"
source_of_truth:
  - "src/app/globals.css"
  - "src/components/landing/band.tsx"
  - "src/components/landing/band-wrap.tsx"
  - "src/components/layout/top-nav.tsx"
  - "src/components/layout/mobile-tab-bar.tsx"
  - "src/components/home/today-view.tsx"
  - "src/components/home/right-panel.tsx"
spacing_base_px: 4
allowed_spacing_steps: [0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24]
omitted:
  - "/admin/* 与 /privacy、/terms、/certificate/[code]、/payment/return 逐页栅格与留白细则"
  - "浏览器多断点（320–1440px）scrollWidth 实测截图"
---

# 版式与空间层级专项规范（`layout.md`）

> 隶属 [`DESIGN.md`](../../DESIGN.md)「1+7 模板体系」之**版式专项**。

## 1. 字体与字号层级（`observed`）

- **零网络字体硬边界**：全站严禁引入 `next/font` 或外部 woff2，确保首屏 0 字体网络请求。
  - 无衬线正文 `--font-sans`：PingFang SC / Microsoft YaHei / Noto Sans CJK SC / Source Han Sans SC / Hiragino Sans GB / system-ui。
  - 等宽数据 `--font-mono`：JetBrains Mono（仅本机命中）/ ui-monospace / SFMono-Regular / Menlo / Consolas。**仅用于数字、日期、代码、层级编号与英文标识，禁止用于中文正文。**
  - 书卷衬线 `.font-chromatic`：Georgia / Noto Serif SC / Songti SC / SimSun（`letter-spacing: -0.02em`），用于落地页与 App 主标题、品牌字标与关键统计数字。

| 档位 | Token | 像素 | 典型用途 |
|---|---|---:|---|
| 最小脚注 | `--text-2xs` | 9.5px | 快捷键徽标 |
| 极小标识 | `--text-micro` | 10px | 徽章、计数角标、深底眉题 |
| 辅助标签 | `--text-caption` | 11px | 卡片说明、行内 meta |
| 紧凑正文 | `--text-body-sm` | 12px | 列表 meta、顶栏导航项 |
| 默认正文 | `--text-body` | 13px | **全站默认正文** |
| 大正文 | `--text-body-lg` | 15px | 输入框文字、主按钮文案 |
| 小标题 | `--text-title-sm` | 17px | 卡片标题、弹窗标题 |
| 面板标题 | `--text-title` | 19px | 视图与区块标题 |
| 大标题 | `--text-title-lg` | 24px | 区块主数值、大标题 |
| 展示数值 | `--text-display-sm` | 28px | 百分比、额度展示数字 |
| 展示标题 | `--text-display` / `-lg` | 40px / 48px | 落地页大标题 |

> 移动端兜底（`observed`）：`≤640px` 下 `globals.css` 强制 `input, textarea, select { font-size: 16px !important; }`，组件内不要覆盖。

## 2. 间距节奏与圆角层级（`observed` + 已确认）

- **间距**：只允许 Tailwind 4px 阶的 15 个注册档位（`0.5` 到 `24`，即 `2px` 到 `96px`），禁止 `p-[13px]`、`py-3.5`、`pl-9` 等任意值或档位外整数。
- **卡片内距**：默认 `p-6`（24px），紧凑 `sm` 为 `p-4`（16px）。
- **圆角分层**：
  - `4px`（`chip-sm`）/ `6px`（`tag`：Tag、CheckBox）/ `8px`（`tile`：快捷键、icon-xs）
  - **`10px`（`icon`：顶栏操作钮与图标按钮统一目标值，已确认）**
  - `12px`（`field`：Input、Textarea、SearchField、`Button variant="app"`）
  - `16px`（`card`：Card、Stat）
  - `20px`（`popover`：Modal、抽屉顶角）
  - `999px`（`pill`：主/次 CTA、Chip、Badge、Toaster）

## 3. 页面壳层与断点结构（`observed`）

### 3.1 落地页（`/`）
- 外层 `.lp` 整页滚动（`overflow-x: clip`），章节使用 `<Band tone="base | light | dark">` 三色交替，纵向留白 `py-16`（`<680px`）/ `py-[100px]`（`≥680px`）。
- 版心 `<BandWrap>`：`min(1200px, 100% - 80px)`（`<680px` 收窄为 `calc(100% - 44px)`）。
- `1180px` 起分栏：Hero `560px_1fr`、双栏 `1fr_400px`、页脚 `380px_1fr`；以下单列堆叠。

### 3.2 App 工作区（`/app?view=today|plans|steps|timeline|calendar`）
- 外层 `body` 锁定 `overflow: hidden`，由内部视图区独立滚动。
- **顶栏 `TopNav`**：`<768px` 高 `60px`（仅品牌 + 右侧紧凑动作）；`≥768px` 高 `76px`（含横向主导航与快捷键脚注）。
- **移动端底栏 `MobileTabBar`**：`<768px` 固定底部，高 `56px + env(safe-area-inset-bottom)`，`z-50`。
- **今日视图 `TodayView`**：`lg`（`1024px`）起两列 `340px_minmax(0,1fr)`，`2xl`（`1536px`）起 `360px_minmax(0,1fr)`；`max-lg` 底部预留 `calc(148px + env(safe-area-inset-bottom))` 避免与 TabBar / 悬浮 AI 按钮重叠。
- **右侧 AI 栏 `RightPanel`**：`>1024px` 固定可折叠右栏（展开 `350px` / 折叠 `36px`，暖纸底）；`≤1024px` 转为右下悬浮入口 + `82vh` 底部抽屉。

## 4. Z-Index 空间层级（`observed`）

```
底层内容流 (auto)
  └─ 悬浮 AI 入口 (z-40)
      └─ 移动端底栏 MobileTabBar (z-50)
          └─ Modal 7 层阶梯：newTask(100) → drawer(150) → detail(200) → confirm(300) → ritual(350) → danger(360) → milestone(400)
              └─ 新手引导聚光灯 / 气泡卡 (500–502)
                  └─ 全局 Toaster (9999)
```

## 5. 防溢出与嵌套红线（已确认）

- 卡片最多嵌套 **2 层**（已确认硬规则）。
- 三列数字区与栅格项必须带 `min-w-0`，允许单位换行，防止固定左栏溢出。
- 仅甘特图/时间轴类容器允许内部横向滚动（`min-w-[1180px]` + 滑动提示），任何页面禁止出现整页级横向滚动条。
