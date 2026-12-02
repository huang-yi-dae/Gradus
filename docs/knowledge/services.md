# 会员、支付与后台服务

[返回 Wiki 首页](./README.md)

## 容量、额度和购买

任务容量和任务操作由会员规则检查。AI 规划走额度预留和结算路径，具体分支取决于商业配置和支付供应商。商品目录、权益查询和规划调用是不同的代码入口。[会员配额](../../src/lib/membership/quota.ts) · [商品目录](../../src/lib/commerce/catalog.ts) · [额度预留与结算](../../src/lib/commerce/credits.ts) · [观猹扣次](../../src/lib/commerce/watcha-usage.ts)

观猹购买路径通过服务端查询权益。用户支付回跳后，客户端按限次轮询策略重新检查到账，显示状态时应以该次购买的确认依据为准。仓库也保留支付宝订单和通知接口，部署是否启用某条路径取决于环境配置。[观猹权益接口](../../src/app/api/payments/watcha/access/route.ts) · [支付回跳页](../../src/app/payment/return/page.tsx) · [轮询策略](../../src/lib/commerce/purchase-poll.ts) · [支付宝回调](../../src/app/api/payments/alipay/notify/route.ts)

## 后台任务

| 服务 | 职责与入口 |
| --- | --- |
| 通知 | 以用户为单位保存提醒并提供读取和更新接口。[通知 API](../../src/app/api/notifications/route.ts) |
| 每日摘要 | Cron 调用摘要处理路由。[摘要入口](../../src/app/api/notifications/cron/daily-digest/route.ts) |
| 资源复检 | 处理到期的学习链接，保存检查状态并在需要时生成提醒。[复检入口](../../src/app/api/cron/resource-recheck/route.ts) · [复检业务](../../src/lib/resources/resource-recheck.ts) |

Vercel 的定时路径和计划定义于配置文件。是否在某一环境按时运行，应核对该环境的部署和运行记录。[Vercel 配置](../../vercel.json) · [部署手册](../../DEPLOY.md)
