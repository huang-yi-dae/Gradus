# 会员、支付与后台服务

[返回 Wiki 首页](./README.md)

## 容量、额度和购买

任务容量和任务操作由会员规则检查。AI 规划走额度预留和结算路径，具体分支取决于商业配置和支付供应商。商品目录、权益查询和规划调用是不同的代码入口。[会员配额](../../src/lib/membership/quota.ts) · [商品目录](../../src/lib/commerce/catalog.ts) · [额度预留与结算](../../src/lib/commerce/credits.ts) · [观猹扣次](../../src/lib/commerce/watcha-usage.ts)

免费档可同时保留 2 个未归档计划，每日新建与删除合计最多 10 次。单独创建计划使用任务操作配额和容量。启用商业化时，首次规划和按意见重排共用规划次数，每次成功生成计 1 次。首次发放试用额度为 3 次，已有试用记录沿用原额度。用完后注册账号每天可用 1 次免费规划，北京时间零点刷新。关闭商业化时，免费档首次规划和重排分别计入每日生成及调整额度，访客生成上限为每日 2 次，注册免费档生成上限为每日 5 次，免费档调整上限为每日 10 次。

启用商业化后，落地页和应用的顶栏均提供「购买次数」购物车。已有会话可直接打开会员中心购买页签，无会话时先打开登录。临时访客可查看页签，完成注册或登录后才能购买。爱猹收提供 10 次包（¥9.90）和 30 次包（¥24.90）。实际购买还依赖支付渠道的服务端配置及公网回跳地址。[部署配置](../../DEPLOY.md#14-收款可选)

观猹购买路径通过服务端查询权益。用户支付回跳后，客户端按限次轮询策略重新检查到账，显示状态时应以该次购买的确认依据为准。仓库也保留支付宝订单和通知接口，部署是否启用某条路径取决于环境配置。[观猹权益接口](../../src/app/api/payments/watcha/access/route.ts) · [支付回跳页](../../src/app/payment/return/page.tsx) · [轮询策略](../../src/lib/commerce/purchase-poll.ts) · [支付宝回调](../../src/app/api/payments/alipay/notify/route.ts)

## 后台任务

| 服务 | 职责与入口 |
| --- | --- |
| 通知 | 以用户为单位保存提醒并提供读取和更新接口。[通知 API](../../src/app/api/notifications/route.ts) |
| 每日摘要 | Cron 调用摘要处理路由。[摘要入口](../../src/app/api/notifications/cron/daily-digest/route.ts) |
| 资源复检 | 处理到期的学习链接，保存检查状态并在需要时生成提醒。[复检入口](../../src/app/api/cron/resource-recheck/route.ts) · [复检业务](../../src/lib/resources/resource-recheck.ts) |

Vercel 的定时路径和计划定义于配置文件。是否在某一环境按时运行，应核对该环境的部署和运行记录。[Vercel 配置](../../vercel.json) · [部署手册](../../DEPLOY.md)
