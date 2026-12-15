---
module: motion
title: "动效专项规范"
parent: "../../DESIGN.md"
status: draft
updated: "2026-12-15"
source_of_truth:
  - "src/app/globals.css"
  - "src/components/ui/modal.tsx"
  - "src/components/ui/button.tsx"
  - "src/components/ui/check-box.tsx"
  - "src/components/ui/ai-pill.tsx"
durations_ms: { fast: 120, normal: 200, slow: 300 }
easing:
  out: "cubic-bezier(0.16, 1, 0.3, 1)"
  bounce: "cubic-bezier(0.34, 1.56, 0.64, 1)"
reduced_motion: "强制降级至 0.001s"
omitted:
  - "framer-motion 在各业务组件（如重排动画、通关弹窗）中的逐项动画参数清单"
---

# 动效专项规范（`motion.md`）

> 隶属 [`DESIGN.md`](../../DESIGN.md)「1+7 模板体系」之**动效专项**。
> 优先级位置（已确认）：局部动效处于冲突优先级第 5 位（末位）——**绝不阻碍任务完成、可访问性或造成布局抖动**。

## 1. 时长与缓动令牌（`observed`）

| 令牌 | 数值 | 典型用途 |
|---|---|---|
| `--duration-fast` | `120ms` | 按钮/芯片颜色、描边、微位移（代码现状常写 `150ms`–`180ms`，建议新代码收敛至令牌） |
| `--duration-normal` | `200ms` | 弹层出现（`fadeSlideUp` 240ms）、状态切换、右栏折叠（250ms） |
| `--duration-slow` | `300ms` | 打卡弹跳（`checkBounce` 280ms）、区块级过渡 |
| `--ease-out` | `cubic-bezier(0.16, 1, 0.3, 1)` | 弹层入场、列表浮现、面板展开 |
| `--ease-bounce` | `cubic-bezier(0.34, 1.56, 0.64, 1)` | 仅用于正向完成反馈（打卡、通关） |

> 现状备注（`observed`）：`ds:vars` 显示 `--duration-*` 与 `--ease-bounce` 目前在源码中零引用，组件里多直接写 `duration-150` / `duration-[.16s]`；后续应逐步向上述三档靠拢（`proposed`）。

## 2. 已注册关键帧清单（`observed`，`src/app/globals.css`）

| 关键帧 / 工具类 | 动作描述 | 使用场景 |
|---|---|---|
| `fadeSlideUp` | `opacity 0→1` + `translateY(8px→0)` | `Modal` 面板入场（`0.24s ease-out`） |
| `checkBounce` / `.check-bounce` | `scale(0.4→1.3→0.88→1)`（`0.28s`） | 子任务完成打卡确认 |
| `stairGrow` / `ganttGrow` | `scaleX(0→1)` | 台阶 / 甘特条进度生长 |
| `pop` / `.pop-in[-1..4]` | `scale(0.35→1)` 错峰入场（`0.7s`，间隔 `0.25s`） | 庆祝 / 演示元素分步出现 |
| `shake` / `--animate-shake` | 左右轻抖 `±4px`（`0.32s`） | 表单/订阅输入校验失败提示 |
| `fill` / `--animate-fill` | 横向进度流（`1.6s infinite`） | AI 流水线进行中连接线 |
| `rise` / `--animate-rise` | 逐行浮现（`0.34s`） | 计划预览列表逐行展示 |
| `blink` / `fadeIn` | 呼吸闪烁 / 淡入 | 指示点与轻提示 |

## 3. 控件微交互节奏（`observed`）

- **`Button`**：`active:translate-y-px`（下沉 1px 提供触觉反馈），过渡只绑定 `color, background-color, border-color, box-shadow, scale`。
- **`Chip`**：`hover:-translate-y-px`（上浮 1px + 转白底墨边），是全站唯一的轻量卡片/芯片抬升反馈。
- **`CheckBox`**：`active:scale-90`；`live` 态内部圆点使用 `animate-pulse`。
- **`AiPill`**：旋转圆环必须加 `motion-safe:animate-spin`，静态降级用 `live` 圆点 `motion-safe:animate-pulse`。

## 4. 无障碍回退与禁令

- **强制回退（`observed`）**：`globals.css` 已全局兜底 `@media (prefers-reduced-motion: reduce) { * { animation-duration: .001s !important; transition-duration: .001s !important; } }`；所有循环动画（spin/pulse）应额外使用 `motion-safe:` 前缀。
- **禁令（`proposed`）**：
  - 禁止使用 `transition-all`（必须显式列出过渡属性，防止触发布局重排）。
  - 禁止为非关键装饰元素添加持续循环动画（避免分散学习注意力）。
  - 禁止因入场动画延迟阻塞用户点击或输入。
