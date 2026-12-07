# 任务、AI 与排期

[返回 Wiki 首页](./README.md)

## 从目标到计划

分析接口在客户端请求 `Accept: application/x-ndjson` 时按真实边界推送 `intent → search → plan → validate`（必要时 `revise`）→ `saving`，最后发送结果信封。普通请求以及流开始前的校验和部分澄清分支直接返回 JSON，客户端按响应类型解析。失败结果可携带阶段，取消会通知服务端中止流内工作。右栏与规划弹层共用同一阶段真源，不按耗时伪造百分比；动画在 reduced motion 下关闭。

1. `POST /api/tasks` 校验用户和任务容量，创建目标记录。`GET /api/tasks?withSubtasks=1` 读取当前用户的计划及子任务。[任务 API](../../src/app/api/tasks/route.ts) · [客户端 API](../../src/lib/api/tasks.ts)
2. `POST /api/tasks/[id]/analyze` 在已有目标上运行规划。服务端解析输入，结合用户手写的规划偏好理解目标。需要补充信息时，保存规划草稿并返回澄清问题，用户回答后在同一任务上继续。[分析路由](../../src/app/api/tasks/[id]/analyze/route.ts) · [规划草稿](../../src/lib/ai/planning-brief.ts) · [偏好 API](../../src/app/api/user/instruction/route.ts)
3. 模型生成检索意图，服务端向已配置的检索源查询实际链接，对候选资源进行校验。计划生成后按约束核查，然后计算日期并写回子任务。[提示词](../../src/lib/ai/prompts.ts) · [资源检索](../../src/lib/tavily.ts) · [计划约束](../../src/lib/ai/plan-contract.ts)

新手指引的「试试示例目标」进入演示模式：新建弹窗预填内置目标，提交后弹出与真实分析同一套「智能规划流程」弹层，按 `intent → search → plan → validate` 四阶段本地推进动画（每阶段约 0.9 秒，不模拟模型耗时），四个阶段跑完后才把 `src/features/demo/demo-task.ts` 的固定计划写入客户端任务 store，并直接展示任务与子任务详情。演示不创建数据库任务，不调用 AI、搜索或额度接口，也不消耗规划次数；演示任务的打卡、顺延和删除只在本地 store 内生效。演示阶段由 [use-demo-ritual](../../src/components/home/use-demo-ritual.ts) 驱动，与真实分析共用 [analysis-pipeline](../../src/components/home/analysis-pipeline.ts) 的阶段模型，因此动画表现一致；弹层标题、眉题与完成态会标注「演示模式」，避免被误认为真实调用。演示条目跑到「完成」不会触发首页整表重载（否则会多打一次 `/api/tasks` 并清空演示任务），整表重载时演示任务也会被重新放回 store（见 [use-home-data](../../src/components/home/use-home-data.ts)）。

演示计划生成后由 [demo-tour](../../src/components/home/demo-tour.tsx) 接续引导四步：采纳修订建议（填入调整意见）→ 按意见重排 → 看一个子任务的详情 → 结束演示。演示的「按意见重排」不调用 analyze 接口：面板把建议写进调整框后，重排走本地推演（[replanDemoTask](../../src/features/demo/demo-task.ts) 把每日工时压到 4 小时以内并逐条拉长工期，使「日均工时超阈值」这条建议消失）。面板里的「结束演示并清除示例数据」是演示的终点：它移除客户端 store 里的示例任务与面板条目，并提示演示已结束、示例数据已清除（[use-analysis-panel](../../src/components/home/use-analysis-panel.ts) 的 `stopDemo`）。

资源可用性由 [resource-availability](../../src/lib/resources/resource-availability.ts) 统一判定：`verification_version=1` 的 GET 验证才支持可达与确认开放；链接可达、确认开放、明确已结束、无法确认分开显示。只有课程详情路径接受开课文案，文章、视频和源代码中的通用词不构成课程状态。旧记录的正向开放结论降级为无法确认，已有结课警示保留；复检无法确认时不清除旧的明确结课或失效警示。分享卡与结业证书的工时复用 `planTotalHours`（每日工时 × 工期），不再只累加每日值；精度仅在展示时取一位。

检索源默认按豆包、腾讯云元宝、博查、Tavily、SerpAPI、Brave 的顺序尝试。博查从服务端读取 `BoCha_API_KEY`，结果经过域名白名单过滤。服务未配置、调用失败或没有合格链接时，尝试下一来源。没有来源返回合格链接时，保留搜索词入口。[检索来源配置](../../src/lib/search-providers.ts) · [博查 Web Search 文档](https://docs.bocha.cn/api/web-search)

管理员可在个人中心的「服务调用顺序」为全站分别排序检索来源，以及 Gemini、OpenAI 兼容端点两条模型渠道。顺序存于 `provider_routing`，每次新分析读取一次。模型首选调用失败后，可在本次分析中切换到下一个已配置来源，丢弃失败调用的片段。未设置模型顺序或恢复默认时，沿用 `AI_PROVIDER_MODE` 和原有的环境选择方式。[管理员 API](../../src/app/api/admin/providers/route.ts) · [模型回退](../../src/lib/ai/model-runner.ts)

## 数据与排期

- `tasks` 保存目标、开始日期和 `planning_brief`。`subtasks` 保存各步骤的排序、相对起始日、持续天数、完成状态、认知层级和资源。[任务表结构](../../src/lib/db/schema/tasks.ts)
- 排期器读取当前用户已有的安排，计算新计划的接续位置及子任务时间。今日路线、甘特和日历使用这些计划日期展示任务。日历导出通过当前会话读取用户自己的子任务并生成 ICS。[排期器](../../src/lib/scheduler.ts) · [日历模型](../../src/lib/calendar/calendar-model.ts) · [ICS 接口](../../src/app/api/calendar/ics/route.ts)
- 已生成且全部步骤完成的计划可手动归档；`archived_at` 非空时不占学习计划名额，仍保留在归档区供查阅，详情页只读且不进入今日排期，恢复后可继续编辑。归档时智能分析面板清除该计划的选中状态并隐藏其条目，服务端确认恢复后可重新选中并重排。`PATCH /api/tasks/:id/archive` 接收 `archived` 布尔值，返回 `archivedAt`。恢复与新建共用容量校验，由用户行事务锁保证并发不超额。部署前执行迁移 `0014_task_archive.sql`（`bun run db:migrate`）。[归档路由](../../src/app/api/tasks/%5Bid%5D/archive/route.ts) · [接口契约](../PRD.md#62-关键接口详解)
- 计划详情与子任务操作经任务接口持久化。改动排期或完成状态时，优先复用任务和日期模型，检查受影响视图是否仍一致。[任务查询](../../src/lib/db/queries/tasks.ts) · [任务详情 API](../../src/app/api/tasks/[id]/route.ts) · [子任务 API](../../src/app/api/tasks/[id]/subtasks/[subtaskId]/route.ts)
