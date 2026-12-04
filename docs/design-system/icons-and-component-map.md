# Gradus 图标与 UI 组件代码地图

- 更新：2026-12-04
- 适用范围：Gradus Web UI
- 目标：更换 UI 时优先替换设计变量和核心组件，并自动发现旧样式残留

## 1. 单一真源

| 层 | 真源 | 作用 |
|---|---|---|
| 设计变量 | `src/app/globals.css`、`src/lib/design-tokens.ts` | 颜色、圆角、间距、字体、阴影 |
| UI 原语 | `src/components/ui/<file>.tsx` | Button、Card、Input、Modal、Badge 等 |
| 功能组件 | `src/components/home|task|landing|layout` | Gradus 业务组合 |
| 页面采用表 | `scripts/ds-check/ui-adoption-map.json` | 页面、功能组件、UI 原语关系 |
| 页面检查 | `bun run ds:ui` | 未登记页面、缺失文件、无 UI 原语页面、Token 债务 |
| 图标约束 | `eslint.config.mjs` 的 `gradus/icon-stroke` | 禁止 UI 图标使用非 2 描边 |

图标直接使用 `lucide-react` 具名导入，不建设通用 `Icon` 封装层。

## 2. 图标契约

| 项目 | 规定 |
|---|---|
| 字形来源 | Lucide |
| viewBox | `0 0 24 24` |
| 描边 | `strokeWidth={2}` |
| 端点/拐角 | `round` |
| 颜色 | `currentColor`，由容器语义 Token 控制 |
| 装饰图标 | `aria-hidden="true"`、`focusable="false"` |
| 纯图标按钮 | 必须提供可读 `aria-label` |
| 加载 | `Loader2` + `motion-safe:animate-spin` |
| 禁止 | 渐变、滤镜、位图、`<text>`、默认调色板色 |

尺寸档位：

| 档位 | 尺寸 | 场景 |
|---|---:|---|
| `xs` | 12px | Tag、紧凑徽章、复选框内勾 |
| `sm` | 14px | 小按钮、列表行尾、成长等级 |
| `md` | 16px | 默认按钮、输入框、弹窗关闭钮、Toast |
| `lg` | 20px | 导航、卡片图标、页头操作 |
| `xl` | 24px | 空状态、功能图标、结果页 |
| `2xl` | 32/48px | 空状态主视觉、庆祝结果 |

## 3. 高频语义映射

| 语义 | 图标 |
|---|---|
| 今日路线 | `CalendarDays` |
| 任务色谱 | `ListTodo` |
| 拾级天梯 | `TrendingUp` |
| 接续排期 | `Clock` |
| 日历 | `CalendarRange` |
| 新建 | `Plus` |
| AI | `Sparkles` |
| 搜索 | `Search` |
| 通知 | `Bell` |
| 完成 | `Check` |
| 关闭 | `X` |
| 外链 | `ExternalLink` |
| 标签 | `Tag` |
| 会员 | `Crown` |
| 警告 | `TriangleAlert` |
| 内联错误 | `CircleAlert` |
| Toast 错误 | `OctagonX` |
| 加载 | `Loader2` |

导航图标真源是 `src/components/layout/nav-items.ts` 的 `NAV_ITEMS` 与 `navItemForView`。主导航、移动 Tab 和命令面板必须复用。

## 4. UI 原语代码地图

| 设计对象 | 代码入口 | 图标规则 |
|---|---|---|
| 品牌标识 | `src/components/ui/gradus-logo.tsx` | 品牌资产，不走 Lucide |
| 主按钮 | `src/components/ui/button.tsx` | 由 size 自动控制 12/14/16px |
| 图标按钮 | `src/components/ui/icon-button.tsx` | 40px 容器，默认 16px 图标 |
| 搜索框 | `src/components/ui/input.tsx` | `SearchField.icon` 固定 16px |
| 徽章/标签 | `src/components/ui/badge.tsx` | 默认 12px 图标 |
| Chip | `src/components/ui/chip.tsx` | 默认 14px 图标 |
| 三态复选框 | `src/components/ui/check-box.tsx` | `Check` 12px；live 用圆点 |
| 弹窗 | `src/components/ui/modal.tsx` | 标题图标 16–20px，关闭钮 16px |
| 确认弹窗 | `src/components/ui/confirm-dialog.tsx` | `AlertTriangle` 16px |
| 卡片 | `src/components/ui/card.tsx` | 容器负责颜色，图标继承 `currentColor` |
| 统计卡 | `src/components/ui/stat.tsx` | 无固定图标槽；辅助图标放 `foot` |
| 标题 | `src/components/ui/heading.tsx` | 不使用图标；强调仅通过 `accentDot` |
| 眉题/等宽信息 | `src/components/ui/eyebrow.tsx` | 不使用图标 |
| 时间色谱轨 | `src/components/ui/chromatic-track.tsx` | 数据语义图形，不使用 Lucide |
| 层级标签 | `src/components/ui/chromatic-tag.tsx` | 色块即语义，不重复添加图标 |
| Toast | `src/components/ui/sonner.tsx` | 16px，固定状态映射 |
| AI 状态 | `src/components/ui/ai-pill.tsx` | 加载圈保留 CSS |

## 5. 页面采用表

机器可读真源：`scripts/ds-check/ui-adoption-map.json`。

当前登记：

- `/`：落地页。
- `/app`：工作区与移动 Tab。
- `/task/[id]`：任务详情。
- `/task/parity-probe`：无数据库视觉探针。
- `/payment/return`：支付返回。
- `/admin/providers`：服务调用顺序管理。

新增页面必须同步登记；否则 `bun run ds:ui` 失败。

## 6. 更换 UI 的标准流程

1. 明确改版范围：只换主题，还是同时换组件形态。
2. 优先修改设计变量，不逐页写颜色和间距。
3. 修改需要变化的 UI 原语。
4. 只修改结构确实变化的功能组件和页面。
5. 运行 `bun run ds:ui`，处理未登记页面和缺失组件。
6. 运行 `bun run ds:imports`、`bun run ds:tokens`、`bun run ds:vars`、`bun run lint`。
7. 按页面采用表逐页截图验收，确认没有旧版本残留。
8. 更新本知识页和前端 Wiki。

## 7. 明确例外

- `GradusLogo` 品牌标识。
- 社交平台官方品牌 SVG。
- 进度环等数据可视化 SVG。
- 文案中的流程箭头 `→`。
- 快捷键提示 `↑↓`、`↵`、`⌘K`。
- 服务端生成的 Markdown 学习资源内容。

例外不等于不受控：新增例外必须在本页登记原因。
