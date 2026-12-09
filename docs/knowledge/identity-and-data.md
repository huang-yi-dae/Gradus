# 账号与数据库

[返回 Wiki 首页](./README.md)

## 会话与账号归属

应用用自托管 JWT Cookie 表示会话。受保护入口可通过中间件获得临时访客身份，路由仍通过 `requireAuth` 验证会话并读取数据库里的账号。浏览器 UI 通过 `useSessionUser` 读取用户快照。[中间件](../../src/middleware.ts) · [服务端认证](../../src/lib/auth/index.ts) · [客户端会话](../../src/lib/auth-shim.ts)

观猹 OAuth 回调校验授权状态、用授权码获取凭据，再按观猹身份识别账号或处理绑定。回调地址固定收敛到正式站点，`*.vercel.app` 预览域名会被替换。[回调地址解析](../../src/lib/auth/watcha-redirect.ts) · [观猹回调](../../src/app/api/auth/oauth/watcha/callback/route.ts) · [观猹接入资料](../integrations/watcha/oauth2.md)

游客数据不再在登录时静默合并：邮箱注册、邮箱登录与观猹登录只把游客账号标记为待迁移，由 `GET/POST /api/user/guest-migration` 查询、迁移或清理，前端在登录后弹出确认。邮箱验证、改密和账号合并各有对应接口和账号校验逻辑。[游客迁移](../../src/lib/auth/guest-migration.ts) · [账号合并](../../src/lib/auth/merge-accounts.ts) · [账号设置](../development/account-settings.md)

## 数据归属

| 数据 | 主要内容与入口 |
| --- | --- |
| 账号 | 会话版本、登录身份、会员状态、手写规划偏好。[用户表](../../src/lib/db/schema/users.ts) |
| 计划与子任务 | 计划归用户所有，子任务通过计划关联。对外访问按当前会话的用户身份校验。[任务表](../../src/lib/db/schema/tasks.ts) · [任务查询](../../src/lib/db/queries/tasks.ts) |
| 会员和支付 | 兑换码、使用记录、订单、额度和扣次预留。[会员表](../../src/lib/db/schema/membership.ts) · [商业表](../../src/lib/db/schema/commerce.ts) |
| 通知和资源检查 | 用户通知和按用户、URL 保存的复检状态。[通知表](../../src/lib/db/schema/notifications.ts) · [资源复检表](../../src/lib/db/schema/resource-checks.ts) |
| 供应商顺序 | 全站单行配置，只能由通过服务端管理员校验的会话读写，记录的是供应商 ID。[配置表](../../src/lib/db/schema/provider-routing.ts) · [管理员 API](../../src/app/api/admin/providers/route.ts) |

## 结构与迁移

Drizzle schema 描述应用读取的结构，迁移 SQL 与仓库 journal 描述应用结构的演进，目标库另有自己的迁移账本。`ensureSchema` 会补齐一部分运行时结构，迁移核查因此需要分别对照账本和表结构。OAuth 等读取完整用户记录的入口会受新增列缺失影响。遇到 `oauth_callback_failed` 时，优先从服务端日志确认失败阶段。[迁移目录](../../src/lib/db/migrations/) · [运行时补齐](../../src/lib/db/ensure-schema.ts) · [生产库核查](../../DEPLOY.md#72-生产库迁移漂移核查生产库必做)

生产库实例必须与函数同区。2026-12-09 起生产库是 Neon `ap-southeast-1`（新加坡），切换前在 `us-east-2`；旧库仍在线，只作回滚用。连接串只放在平台环境变量和本地 `.env*`，不进文档。区域与回滚约束见 [开发、测试与发布](./development-and-release.md#生产拓扑)。
