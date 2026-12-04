# Gradus UI 替换验收记录

- 日期：2026-12-04
- 范围：项目级 UI 采用保障、图标契约、组件迁移、文档同步
- 状态：自动化验收通过；人工视觉复核待补

## 实施前基线

| 检查 | 结果 |
|---|---|
| `bun run ds:imports` | exit 0，0 违规 |
| `bun run ds:tokens` | exit 0，885 处 / 76 文件，0 回归 |
| `bun run ds:vars` | exit 0，6 处基线豁免局部变量 |
| `bun run lint` | exit 0，0 errors / 9 warnings |

## 实施后结果

| 检查 | 结果 |
|---|---|
| `bun run test` | exit 0，312 pass / 9 skip / 0 fail |
| `bun run ds:imports` | exit 0，0 违规 |
| `bun run ds:tokens` | exit 0，881 处 / 76 文件，0 回归 |
| `bun run ds:vars` | exit 0，6 处基线豁免局部变量 |
| `bun run ds:ui` | exit 0，6 个页面登记，无缺失文件 |
| `bun run ds:report` | exit 0，四项检查全部通过 |
| `bun run lint` | exit 0，0 errors / 6 warnings |
| `bun run build` | 进程级环境覆盖后 exit 0 |

### 构建环境说明

直接运行 `bun run build` 时，Next.js 加载 `.env.production.local`，其中 `AI_PROVIDER_BASE_URL`、`DATABASE_URL`、`VERCEL_URL` 为占位值，导致 API 路由配置收集失败。未修改或输出这些私密文件；最终构建仅在进程内用 `.env.local` 的有效值覆盖后通过。`bun run check:env` 默认口径通过，0 阻断项。

## 浏览器自动检查

使用系统 Chrome Headless 与 CDP 检查：

| 场景 | 视口 | 横向溢出 | 文本状态字形 | SVG 数量 |
|---|---:|---|---:|---:|
| 落地页桌面 | 1440×1000 | 无 | 0 | 12 |
| 落地页移动 | 390×844 | 无 | 0 | 12 |
| 任务详情桌面 | 1440×1000 | 无 | 0 | 17 |
| 任务详情移动 | 390×844 | 无 | 0 | 17 |
| App 桌面 | 1440×1000 | 无 | 0 | 19 |
| App 移动 | 390×844 | 无 | 0 | 19 |

截图路径：

- `output/ui-replacement/landing-desktop.png`
- `output/ui-replacement/landing-mobile.png`
- `output/ui-replacement/task-detail-desktop.png`
- `output/ui-replacement/task-detail-mobile.png`
- `output/ui-replacement/app-desktop.png`
- `output/ui-replacement/app-mobile.png`

## 新手引导补色

- `tour-card.tsx` 步骤图标容器由旧黄色 `bg-accent-soft text-accent-ink` 改为当前暖纸底强调 `bg-error-soft text-error`。
- 引导内图标尺寸收敛：步骤图标 20px、关闭 16px、行尾箭头 14px、帮助入口 14px。
- 新增 `tour-card.test.tsx`：同时防止旧黄色 Token 和旧尺寸回归。
- 子 agent 独立审查结论：无阻断问题；新配色在浅色/深色主题对比度均达标，无交互回归。
- CDP 实测桌面与移动端：引导正常打开，计算色为 `rgba(168, 51, 27, 0.1)` / `rgb(168, 51, 27)`，无旧黄色类，无横向溢出。

## 限制

当前会话的图片读取工具被禁用，无法人工查看截图。已完成截图生成、DOM/布局自动检查和关键组件存在性检查，但以下项目仍需人工复核：

- 图标与文字的光学对齐。
- 深浅主题下的视觉对比度。
- hover/focus-visible 的实际观感。
- 390px 下图标与文字的拥挤程度。

## 结论

- 新增 UI 样式无 Token 基线回归。
- 新增页面必须进入采用表，否则 `ds:ui` 失败。
- UI 图标非 2 描边会被 Lint 阻断。
- 核心完成态不再依赖文本 `✓/○`。
- 命令面板与主导航复用同一导航图标真源。
- 截图证据已保存，人工视觉复核作为后续验收项。
