---
module: interaction
title: "交互、状态与界面语言专项规范"
parent: "../../DESIGN.md"
status: draft
updated: "2026-12-15"
source_of_truth:
  - "docs/knowledge/frontend.md"
  - "src/components/ui/modal.tsx"
  - "src/components/ui/confirm-dialog.tsx"
  - "src/components/ui/sonner.tsx"
  - "src/components/home/right-panel.tsx"
focus_ring: "outline-2 outline-offset-2 outline-accent"
omitted:
  - "移动端手势交互（左右滑、长按）是否启用未确认"
  - "/admin/* 管理后台的批量操作与审核流交互细则"
---

# 交互、状态与界面语言专项规范（`interaction.md`）

> 隶属 [`DESIGN.md`](../../DESIGN.md)「1+7 模板体系」之**交互专项**。

## 1. 焦点、键盘与浮层交互（`observed`）

- **全局焦点环**：所有可聚焦控件统一使用点缀黄 `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent`（`Input` / `Textarea` / `SearchField` 聚焦为墨边 + 点缀黄 3px 外环）。
- **弹层焦点与关闭**：
  - `Modal` 打开时通过 `useModalFocus` 接管焦点；默认支持 `ESC` 与点击遮罩关闭。
  - `busy=true`（提交/跳转进行中）时强制屏蔽 `ESC`、遮罩点击并禁用关闭钮，防止中途状态撕裂。
  - **AI 规划弹层例外（`observed`）**：点击「后台运行」或关闭仅收起界面、不取消后台分析，右栏可随时恢复查看进度。
- **破坏性操作**：一律走 `ConfirmDialog`（`role="alertdialog"`，`destructive=true` 落 `danger` 层 `z=360`，可压住进行中的 AI 流水线遮罩），禁止原生 `window.confirm`。
- **快捷键与命令面板（`observed`）**：桌面端 `≥768px` 显示快捷键脚注；支持 `⌘K` 打开命令面板、`N` 新建学习任务、方向键在虚拟列表中定位子任务（自动滚入视口再挂载）。
- **新手引导避让（`observed`）**：引导遮罩（`z=500–502`）遇到重排动画或任务详情弹层时整体让位，结束后回到当前步骤。

## 2. 强制完备状态矩阵（已确认 · 硬规则）

所有数据列表、面板与表单必须显式覆盖以下状态，不得留白或静默失败：

| 状态 | 规范要求 |
|---|---|
| **加载态（Loading）** | 使用骨架屏（如 `ListSkeleton`）或 `Loader2` 旋转提示；提交按钮置 `disabled` / `busy` |
| **空态（Empty）** | 提供清晰的中文说明与下一步可执行入口（如新建目标 / 清空筛选），禁止只显示空白或假占位数据 |
| **错误态（Error）** | 表单字段用 `invalid` prop + 具体错误文案；列表/请求失败展示错误说明与**重试**按钮；AI 对话失败重试需恢复用户草稿 |
| **外部资源安全态（`observed`）** | 学习资源库与详情中，**失效或待复检的外部链接不可直接打开**，需明确状态标签并提供复检/替代操作 |
| **反馈出口（`observed`）** | 瞬时操作反馈统一走 `sonner` `toast()`（底部居中深药丸，5000ms）；打卡后用时/体验反馈使用暖纸浅色卡 + 描边按钮，可跳过，不用纯黑底 |

## 3. 界面语言与去「AI 味」文案规范（`observed` + 已确认）

1. **中文优先**：默认语言为 `zh-CN`（即使系统语言为 `en-US` 也不抢首屏）；仅用户显式切换时在 App 内显示英文；落地页仅输出中文。
2. **中文界面边界**：
   - 操作按钮、状态词、单位、提示与 `aria-label` 一律使用中文。
   - 任务标题、描述、标签与外部资源数据**保留用户原文**。
   - **省略装饰性英文眉题与解释性废话副标题**：`Modal` 与 `GradusLogo` 已通过 `useChinese()` 自动隐藏中文模式下的英文眉题/副标；保留真正有价值的表单约束、操作说明与真实反馈。
3. **禁止空口号与假数据**：禁止编写「赋能」「一站式」「99.9% 效率提升」等虚构营销文案或假指标。

## 4. 验收要点

- 仅用键盘（`Tab` / `Shift+Tab` / `Enter` / `ESC`）可完整操作导航、新建目标、勾选子任务与关闭弹窗，且焦点环全程清晰可见。
- 断网或接口报错时，页面不白屏，可看到明确中文提示与重试路径。
