# 系统架构

[返回 Wiki 首页](./README.md)

Gradus 的 Web 界面和 API 位于同一个 Next.js App Router 应用。浏览器通过同源 API 访问数据，服务端通过 Drizzle 和 PostgreSQL 保存账号、学习计划、通知及商业数据。具体依赖版本见 [package.json](../../package.json)。

## 应用入口

| 入口 | 职责 |
| --- | --- |
| [`/`](../../src/app/page.tsx) | 品牌落地页和产品更新 |
| [`/app`](../../src/app/app/page.tsx) | 主工作区，`view` 参数选择首屏视图 |
| [`/history`](../../next.config.ts) | 旧入口，跳转到 `/app?view=plans` |
| [`/task/[id]`](../../src/app/task/[id]/page.tsx) | 单个计划的独立详情页 |
| [`/task/parity-probe`](../../src/app/task/parity-probe/page.tsx) | 无数据库视觉探针 |
| [`/payment/return`](../../src/app/payment/return/page.tsx) | 支付返回与权益核对 |
| [`/admin/providers`](../../src/app/admin/providers/page.tsx) | 服务调用顺序管理 |
| [`/admin/courses`](../../src/app/admin/courses/page.tsx) | 公共课程候选审核（仅管理员） |
| [`/api`](../../src/app/api/) | HTTP 入口，按认证、任务、商业、资源等业务划分 |
| `PATCH /api/tasks/:id/archive` | 按会话归档或恢复计划，使用 `tasks.archived_at` 保存状态。[路由](../../src/app/api/tasks/%5Bid%5D/archive/route.ts) |

## 请求与数据流

```mermaid
flowchart LR
    layout[Next.js 根布局] --> workspace[App 工作区与客户端状态]
    workspace --> client[同源 API 客户端]
    client --> handlers[Route Handlers]
    handlers --> auth[会话校验与用户归属]
    auth --> domain[任务、账号等业务逻辑]
    domain --> db[(PostgreSQL)]
    domain --> providers[AI、搜索及支付服务]
```

1. 根布局读取当前会话对应的用户，将用户快照和主题、语言等 Provider 注入应用。[根布局](../../src/app/layout.tsx)
2. 工作区订阅用户与任务状态，经 `src/lib/api/` 发起请求。任务 store 保存服务端返回的计划和子任务，页面再派生日期分组、筛选和展示状态。[工作区初始化](../../src/components/home/home-page.tsx) · [任务加载](../../src/components/home/use-home-data.ts) · [任务 store](../../src/features/tasks/store.ts)
3. 受保护的路由解析会话并校验用户归属，再调用业务函数和数据库查询。AI、支付和资源抓取的供应商调用由服务端发起。[认证入口](../../src/lib/auth/index.ts) · [数据库连接](../../src/lib/db/client.ts) · [开发参考](../development/agent-reference.md)

错误监控在 `src/instrumentation.ts`（Node 与 Edge，按 `NEXT_RUNTIME` 分支并导出 `onRequestError`）和 `src/instrumentation-client.ts`（浏览器）初始化。DSN 留空时不初始化、不产生请求；错误全量上报，追踪采样 `0.1`，不启用 Session Replay。环境变量与构建期 source map 上传见[开发参考](../development/agent-reference.md)。

同一个学习目标可以同时出现在多个视图中。任务、子任务、排期及完成状态以服务端记录为准，各个视图根据同一数据生成自己的表现。[任务、AI 与排期](./tasks-and-planning.md)
