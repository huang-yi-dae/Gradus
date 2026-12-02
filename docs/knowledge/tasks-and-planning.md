# 任务、AI 与排期

[返回 Wiki 首页](./README.md)

## 从目标到计划

1. `POST /api/tasks` 校验用户和任务容量，创建目标记录。`GET /api/tasks?withSubtasks=1` 读取当前用户的计划及子任务。[任务 API](../../src/app/api/tasks/route.ts) · [客户端 API](../../src/lib/api/tasks.ts)
2. `POST /api/tasks/[id]/analyze` 在已有目标上运行规划。服务端解析输入，结合用户手写的规划偏好理解目标。需要补充信息时，保存规划草稿并返回澄清问题，用户回答后在同一任务上继续。[分析路由](../../src/app/api/tasks/%5Bid%5D/analyze/route.ts) · [规划草稿](../../src/lib/ai/planning-brief.ts) · [偏好 API](../../src/app/api/user/instruction/route.ts)
3. 模型生成检索意图，服务端向已配置的检索源查询实际链接，对候选资源进行校验。计划生成后按约束核查，然后计算日期并写回子任务。[提示词](../../src/lib/ai/prompts.ts) · [资源检索](../../src/lib/tavily.ts) · [计划约束](../../src/lib/ai/plan-contract.ts)

## 数据与排期

- `tasks` 保存目标、开始日期和 `planning_brief`。`subtasks` 保存各步骤的排序、相对起始日、持续天数、完成状态、认知层级和资源。[任务表结构](../../src/lib/db/schema/tasks.ts)
- 排期器读取当前用户已有的安排，计算新计划的接续位置及子任务时间。今日路线、甘特和日历使用这些计划日期展示任务。日历导出通过当前会话读取用户自己的子任务并生成 ICS。[排期器](../../src/lib/scheduler.ts) · [日历模型](../../src/lib/calendar/calendar-model.ts) · [ICS 接口](../../src/app/api/calendar/ics/route.ts)
- 计划详情与子任务操作经任务接口持久化。改动排期或完成状态时，优先复用任务和日期模型，检查受影响视图是否仍一致。[任务查询](../../src/lib/db/queries/tasks.ts) · [任务详情 API](../../src/app/api/tasks/%5Bid%5D/route.ts) · [子任务 API](../../src/app/api/tasks/%5Bid%5D/subtasks/%5BsubtaskId%5D/route.ts)
