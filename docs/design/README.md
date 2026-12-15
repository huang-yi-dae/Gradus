# Gradus 设计文档目录（`docs/design/`）

> **状态**：`draft`（待最终转正） · **体系**：木渡川「1+7 模板体系」 · **更新日期**：2026-12-15

本目录与仓库根目录的 [`DESIGN.md`](../../DESIGN.md) 共同构成拾级（Gradus）面向 AI 编码与人工评审的 **1+7 设计事实源**。原则：**先改规范，再改代码**（演进阶段：`seed → draft → verified`）。

---

## 1+7 文档地图

### 主文档（1）
| 文件 | 角色 | 状态 |
|---|---|---|
| [`DESIGN.md`](../../DESIGN.md) | **整站主规范**（YAML 量化参数、视觉定位、冲突优先级、去 AI 味红线、验收标准、`omitted` 清单与三行速查卡） | `draft` |

### 专项子文档（7）
| 模块 | 文件 | 职责范围 | 状态 |
|---|---|---|---|
| 色卡 | [`palette.md`](./palette.md) | 奶油本色 / 墨黑暗面、朱红强调、点缀黄边界、深色带收口、时间色谱 L1→L6、会员用量四色 | `draft` |
| 版式 | [`layout.md`](./layout.md) | 零网络字体栈、12 档字号、4px 间距阶、圆角体系、落地页/App 壳断点与 z-index 阶梯 | `draft` |
| 组件 | [`components.md`](./components.md) | 17 个 UI 原语清单、变体/尺寸/状态矩阵、顶栏与图标钮 10px 圆角收口 | `draft` |
| 图标 | [`icons.md`](./icons.md) | `lucide-react` 具名导入、`strokeWidth={2}`、7 档尺寸、高频语义映射与 `GradusLogo` | `draft` |
| 动效 | [`motion.md`](./motion.md) | 120/200/300ms 时长、缓动、已注册关键帧与 `prefers-reduced-motion` 回退 | `draft` |
| 交互 | [`interaction.md`](./interaction.md) | 焦点环、Modal 7 层与 `busy` 锁、加载/空/错误完备态、中文界面语言与无障碍 | `draft` |
| 三维 | [`3d.md`](./3d.md) | 纯 2D 项目适用性声明与禁令（占位保持 1+7 完整，不编造参数） | `not-applicable` |

### 配套审计与既有文档
| 文件 | 角色 | 状态 |
|---|---|---|
| [`docs/design/audit.md`](./audit.md) | **现状代码审计报告**（提取真实模式、量化脚本债务、只记录不修复） | `draft` |
| [`docs/design-system/tokens.md`](../design-system/tokens.md) | 历史令牌词典（与 `globals.css` / `design-tokens.ts` 对照） | 既有参考 |
| [`docs/design-system/design-system.md`](../design-system/design-system.md) | 历史组件契约（部分滞后项见 `audit.md` A2/A4） | 既有参考 |
| [`docs/design-system/rules.md`](../design-system/rules.md) | 自动化脚本闸门规则（`ds:tokens` / `ds:imports` / `ds:vars` / `ds:ui`） | 既有参考 |

---

## 四类标注约定

- **`observed`**：直接来自当前代码、CSS 变量或只读检查脚本输出的客观事实。
- **`inferred`**：根据多处代码与历史文档归纳出的隐含设计意图（经人工确认后标为「已确认」）。
- **`proposed`**：面向后续统一体验或修复漂移的建议方案，当前代码尚未全部满足。
- **`omitted`**：本次未实测、未逐页盘点或尚未拍板的页面、状态与参数；宁可留空，绝不编造。
