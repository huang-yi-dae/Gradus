# 开发、测试与发布

[返回 Wiki 首页](./README.md)

## 开发与验证

| 场景 | 仓库入口 |
| --- | --- |
| 本地运行 | `bun dev`，环境变量名称见 [`.env.example`](../../.env.example)。 |
| 代码检查 | `bun run lint` 和 `bun run test`，按改动范围选择对应文件的测试。 |
| 界面检查 | 检查主题令牌、浏览器交互和设计对照。具体命令见 [开发参考](../development/agent-reference.md#ui-and-design-verification)。 |
| 构建与部署 | `bun run build`，平台配置和发布步骤见 [部署手册](../../DEPLOY.md)。 |

记录验证结果时注明覆盖的边界，例如独立组件、模拟 API 的浏览器验证、真实数据库集成或正式环境行为。部署是否就绪与真实业务流程是否验收分别记录。

## 生产拓扑

2026-12-09 起，函数与数据库同在新加坡，目的是去掉中国访客的两段跨太平洋往返。改动其中一侧前，先确认另一侧的位置，避免出现「函数在新加坡、库在美东」的中间态。

| 层 | 位置 | 说明 |
| --- | --- | --- |
| Web 与 API | Vercel 函数区域 `sin1` | 正式站点 `https://gradus.dpdns.org`，`main` 推送后自动部署 |
| 数据库 | Neon PostgreSQL，`ap-southeast-1` | 生产 `DATABASE_URL` 配在 Vercel 的 Production 环境变量，函数与库同区 |
| 旧库 | Neon `us-east-2` | 迁移前的生产库，仍在线，只作回滚用，不接生产流量 |

区域属于平台项目设置，不在仓库配置里；核对线上实际落点时看响应头 `x-vercel-id`（形如 `hnd1::sin1`），不要从提交或构建日志推断。区域切换的步骤与回滚记录随当轮迁移文档和提交保留，本页只记当前落点。

## 生产发布与版本

- 目标环境连接信息按部署手册核对。部署前或推送到会触发部署的分支前，只读比对该库的迁移账本与待发布版本依赖的实际结构。若出现漂移，按受影响范围判断是否需要先备份、补齐和复查。[生产迁移核查](../../DEPLOY.md#72-生产库迁移漂移核查生产库必做)
- 每次生产迁移保留本轮迁移前的备份。新备份可恢复、迁移结果已核验后，轮换掉上一轮的迁移专用备份。[备份轮换](../../DEPLOY.md#gradus-生产迁移的备份轮换)
- Web 产品版本由 `package.json.version` 与 `PRODUCT_VERSION` 同步维护。安装包更新提示使用独立的 `CURRENT_APP_VERSION`，PRD 版本记录产品文档的演进。[版本来源](../../src/lib/version.ts) · [版本测试](../../src/lib/version.test.tsx) · [Android 打包](../ANDROID_PACKAGING.md)

## 许可与分发

仓库根目录 [LICENSE](../../LICENSE) 为 PolyForm Noncommercial 1.0.0：源码公开，可自行部署、修改与分发，个人与非商业用途免费，商业使用需取得作者授权。README 徽章与文案、PRD 许可证行、落地页源码卡与 `/terms` 第 06 节都复述这份口径，改许可时一起改，避免出现「开源」与「非商用」两套说法。
