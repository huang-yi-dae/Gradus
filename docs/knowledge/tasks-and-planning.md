# 任务、AI 与排期

[返回 Wiki 首页](./README.md)

## 自愿反馈用时

首页与计划详情的真实子任务打卡成功后，显示 16 秒的[用时与体验提示](../../src/components/home/time-feedback-toast.tsx)。预计总时长复用 [totalHoursOf](../../src/lib/workload.ts)，按每日预计工时和工期计算。两项独立保存，跳过或超时不提交剩余项，反馈失败不撤销打卡。演示任务不提交。

[子任务 PATCH](../../src/app/api/tasks/[id]/subtasks/[subtaskId]/route.ts) 在打卡后返回 `completedAt`。反馈请求携带 `action`（`timeFeedback` 或 `experience`）、这次打卡的 `completedAt` 与 `feedback`。服务端只更新当前用户未归档计划里仍处于该次完成状态的子任务。撤销打卡清空反馈。重新规划时原反馈随旧路线保存，新步骤从未完成、无反馈开始。体验分为很喜欢、一般、不喜欢。

[MCP 的 complete_subtask](../../src/lib/mcp/server.ts) 使用同一打卡写入逻辑。撤销会清空反馈，已归档的计划只读。

## 参考学习记录

个人中心默认关闭。读取规划说明时返回开关值。用户展开预览时，[学习偏好接口](../../src/app/api/user/learning-preferences/route.ts) GET 只返回本人的统计、建议和开关，不改变设置。PATCH 接受布尔值 `enabled`，独立于手写说明立即保存。关闭后仍可预览，不删除历史。

- [汇总](../../src/lib/db/queries/learning-preferences.ts)按北京时间统计近 90 天，含归档计划和已替换路线中有效的打卡。删除计划会移除相应样本。未分类步骤只计入总体节奏。
- [建议规则](../../src/lib/learning-preferences.ts)要求至少 5 条用时反馈且快或慢占六成，才建议增加选做练习或缩小步骤。至少 5 个打卡日才参考每日完成步数中位数。步数不代表实际可用时长。
- 同一方式评价至少 3 次且喜欢或不喜欢达到三分之二，才给明确建议。没有评价时，至少两种方式各有 5 个已到期步骤，完成率达到 80% 且领先另一种至少 20 个百分点才给弱建议。分母仅含前 90 个完整自然日到期的当前版本步骤，已替换、今天到期和未来步骤不计。
- 开启后仅在生成计划及按审核意见修订时附加汇总建议。目标、手写要求、时间预算和教学约束优先。读取失败时跳过建议。不会重排已有任务。

## 学习资源库与路线采集

1. 规划检索完成 GET 验证后，按当前用户保存整批可用候选，包括后续未选入计划的结果。仅有 `trust_level=verified` 不足以入库。普通资料要求链接可达，识别为课程详情的页面还须确认开放。过滤搜索占位、登录受限、带常见凭证参数和失效的地址。去掉常见推广参数，同一轮同一网址只计一次。[收录规则](../../src/lib/resources/library-candidates.ts) · [写入和查询](../../src/lib/resources/learning-library.ts)
2. [GET /api/resources/library](../../src/app/api/resources/library/route.ts) 接受 `q`（标题或网址子串）和 `offset`，每页 30 条。记录最近检查结果与上次通过时间。重新检索、已绑定任务的定时复检或库内手动复检会更新状态。命中次数只统计检索轮次，不能代表学习效果。旧任务不批量回填，暂不从库内主动召回推荐。
3. 在计划交付事务内保存有序的步骤编号、标题、主题、相对排期、预估工时、学习方式与认知层级。重排生成新版本，同时保留旧版的最终执行情况。快照不另存原始输入、调整要求、对话、资源或步骤描述。暂不提供路线分享或推荐。

资源采集失败时仍可交付计划。无法核对个人评价时仅保留搜索入口。公共课程读取失败时保留初始目录和联网检索。上线前须核对 0017 至 0022 结构，并同步发布隐私说明。

### 路线执行记录

- [普通规划](../../src/lib/db/queries/tasks.ts)和[观猹交付](../../src/lib/commerce/watcha-usage.ts)在锁定所属计划后共用[写入逻辑](../../src/lib/resources/route-snapshot.ts)。首步 UUID 标识版本，重复交付不新增版本。重排时从本次删除的旧步骤读取完成状态、打卡时间、用时及体验评价和最终相对起始日，记录替换时间及后继版本。采集在事务保存点内执行，采集故障记录警告，主事务回滚时快照也回滚。
- 有效顺延、撤销顺延会追加步骤编号、原起始日、新起始日和调整时间。第 0 天再往前移不计。调整不改原始排期。重排与单步日期调整分开统计。打卡使用最新有效状态，不保存每次打卡或撤销的流水。
- [GET /api/tasks/:id/routes](../../src/app/api/tasks/%5Bid%5D/routes/route.ts) 只供本人读取，归档后仍可查。按新到旧返回 `versions`。每个版本有初始计划和执行对照 `steps`、调整记录 `adjustments`、后继版本 `replacedBy` 和[汇总](../../src/lib/resources/route-execution.ts)。当前版本 `current` 实时读取子任务，已替换版本 `replaced` 读取保存的最终状态。旧快照无法匹配时为 `unknown`，执行数据及汇总为 `null`，不会虚构零完成率。
- `completionRate` 是当前版本已完成步骤数除以总步骤数，范围为 0 到 1。只对已完成步骤统计 `faster`、`as_expected`、`slower` 和 `unanswered`，未填写单独计数。打卡间隔不能代表实际学习时长。第一版不展示路线榜单，路线原文不会用于个性化规划。

### 资源评价与过期审核

- [精选课程](./course-catalog.md)合并到检索候选中，须再核对公开自学资料的正文。资料可学和开放报名分别标识。手动加入使用同一资源库接口的 `POST` 和 `action=addCourse`。
- 资源库的 `PATCH` 接受本人已收录的 `url` 和 `rating`。有帮助、太难了让本人的推荐等级分别上调、下调一级。内容过时、课程已结束会从本人下一次规划的候选中排除该网址，修改或取消可解除。评价不会修改其他用户的结果，不能把机器检查失败的链接变成可用。
- 同一接口的 `POST` 以已收录的 `url` 手动复检，每个账号每分钟最多 10 次。与定时复检登记地址完全一致时同步更新该账号关联的子任务。复检不计作检索命中。资源库超 7 天或缺少核验状态的正向记录显示待复检。
- [规划候选过滤](../../src/lib/resources/library-candidates.ts) 在生成、修订、资源绑定之前统一执行。不可用链接不进模型，整批被过滤时按原检索意图提供搜索入口。模型只能索引过滤后的数组。
- [课程判定](../../src/lib/resource-enrollment.ts) 在识别出的课程页检查当前学期文案及[明确的结课日期或开课区间](../../src/lib/resources/course-dates.ts)，日期按北京时间当天结束计算。单独的发布年份不代表已结课。无当前开放证据、上次验证超过 7 天或缺少检查时间的课程不显示确认开放。已明确结课后遇到空白页或超时保留原警告。动态渲染、需登录或平台文案变化都可能让课程无法确认。

## 从目标到计划

新建任务里的 `POST /api/planning/chat` 只做对话澄清，不写库、不扣规划次数。服务端用 30 秒硬超时包住模型调用，即使 provider 忽略 abort 也会返回明确错误；空回复同样返回可重试提示。前端设 35 秒超时，失败时恢复用户刚输入的草稿，可重试或退回手写目标。

分析接口在客户端请求 `Accept: application/x-ndjson` 时按真实边界推送 `intent → search → plan → validate`（必要时 `revise`）→ `saving`，最后发送结果信封。普通请求以及流开始前的校验和部分澄清分支直接返回 JSON，客户端按响应类型解析。失败结果可携带阶段，取消会通知服务端中止流内工作。右栏与规划弹层共用同一阶段真源，不按耗时伪造百分比；动画在 reduced motion 下关闭。模型流式用量按调用聚合为一条 `ai_call_logs` 记录，不随 SSE 片段重复写库，避免占用单连接队列拖慢后续保存。分析总时限 300 秒，单次模型调用最多 120 秒；路由 `maxDuration` 与 Vercel Hobby 的 300 秒上限一致。

1. `POST /api/tasks` 校验用户和任务容量，创建目标记录。`GET /api/tasks?withSubtasks=1` 读取当前用户的计划及子任务。[任务 API](../../src/app/api/tasks/route.ts) · [客户端 API](../../src/lib/api/tasks.ts)
2. `POST /api/tasks/[id]/analyze` 在已有目标上运行规划。服务端解析输入，结合用户手写的规划偏好理解目标。需要补充信息时，保存规划草稿并返回澄清问题，用户回答后在同一任务上继续。[分析路由](../../src/app/api/tasks/[id]/analyze/route.ts) · [规划草稿](../../src/lib/ai/planning-brief.ts) · [偏好 API](../../src/app/api/user/instruction/route.ts)
3. 模型生成检索意图，服务端向已配置的检索源查询实际链接，对候选资源进行校验。计划生成后按约束核查，然后计算日期并写回子任务。[提示词](../../src/lib/ai/prompts.ts) · [资源检索](../../src/lib/tavily.ts) · [计划约束](../../src/lib/ai/plan-contract.ts)
4. 已创建但没有任何子任务的任务会在计划库里显示为「未生成计划」，卡片提供「重新生成计划」入口，对同一任务重跑 `POST /api/tasks/[id]/analyze` 并在右栏恢复进度，不新建任务。停在待补充条件的草稿显示「待补充目标」，入口改为「继续补充目标」，只聚焦右栏的澄清问题，不重复请求模型。[计划卡片](../../src/components/home/plan-card.tsx) · [分析面板](../../src/components/home/use-analysis-panel.ts)

新手指引的「试试示例目标」进入演示模式：新建弹窗预填内置目标，提交后弹出与真实分析同一套「智能规划流程」弹层，按 `intent → search → plan → validate` 四阶段本地推进动画（每阶段约 0.9 秒，不模拟模型耗时），四个阶段跑完后才把 `src/features/demo/demo-task.ts` 的固定计划写入客户端任务 store，并直接展示任务与子任务详情。演示不创建数据库任务，不调用 AI、搜索或额度接口，也不消耗规划次数；演示任务的打卡、顺延和删除只在本地 store 内生效。演示阶段由 [use-demo-ritual](../../src/components/home/use-demo-ritual.ts) 驱动，与真实分析共用 [analysis-pipeline](../../src/components/home/analysis-pipeline.ts) 的阶段模型，因此动画表现一致；弹层标题、眉题与完成态会标注「演示模式」，避免被误认为真实调用。演示条目跑到「完成」不会触发首页整表重载（否则会多打一次 `/api/tasks` 并清空演示任务），整表重载时演示任务也会被重新放回 store（见 [use-home-data](../../src/components/home/use-home-data.ts)）。

演示计划生成后由 [demo-tour](../../src/components/home/demo-tour.tsx) 接续引导四步：采纳修订建议（填入调整意见）→ 按意见重排 → 看一个子任务的详情 → 结束演示。演示的「按意见重排」不调用 analyze 接口：面板把建议写进调整框后，重排走本地推演（[replanDemoTask](../../src/features/demo/demo-task.ts) 把每日工时压到 4 小时以内并逐条拉长工期，使「日均工时超阈值」这条建议消失）。面板里的「结束演示并清除示例数据」是演示的终点：它移除客户端 store 里的示例任务与面板条目，并提示演示已结束、示例数据已清除（[use-analysis-panel](../../src/components/home/use-analysis-panel.ts) 的 `stopDemo`）。

资源可用性由 [resource-availability](../../src/lib/resources/resource-availability.ts) 统一判定：`verification_version=1` 的 GET 验证才支持可达与确认开放；链接可达、确认开放、明确已结束、无法确认分开显示。只有课程详情路径接受开课文案，文章、视频和源代码中的通用词不构成课程状态。旧记录的正向开放结论降级为无法确认，已有结课警示保留；复检无法确认时不清除旧的明确结课或失效警示。分享卡与结业证书的工时复用 `planTotalHours`（每日工时 × 工期），不再只累加每日值；精度仅在展示时取一位。

检索源默认按豆包、腾讯云元宝、博查、Tavily、SerpAPI、Brave 的顺序尝试。博查从服务端读取 `BoCha_API_KEY`，结果经过域名白名单过滤。服务未配置、调用失败或没有合格链接时，尝试下一来源。没有来源返回合格链接时，保留搜索词入口。[检索来源配置](../../src/lib/search-providers.ts) · [博查 Web Search 文档](https://docs.bocha.cn/api/web-search)

管理员可在个人中心的「服务调用顺序」为全站分别排序检索来源，以及 Gemini、OpenAI 兼容端点两条模型渠道。顺序存于 `provider_routing`，每次新分析读取一次。模型首选调用失败后，可在本次分析中切换到下一个已配置来源，丢弃失败调用的片段。未设置模型顺序或恢复默认时，沿用 `AI_PROVIDER_MODE` 和原有的环境选择方式。[管理员 API](../../src/app/api/admin/providers/route.ts) · [模型回退](../../src/lib/ai/model-runner.ts)

## 数据与排期

- `tasks` 保存目标、开始日期和 `planning_brief`。`subtasks` 保存各步骤的排序、相对起始日、持续天数、完成状态、认知层级和资源。[任务表结构](../../src/lib/db/schema/tasks.ts)
- 排期器读取当前用户已有的安排，计算新计划的接续位置及子任务时间。今日路线、甘特和日历使用这些计划日期展示任务。日历导出通过当前会话读取用户自己的子任务并生成 ICS。[排期器](../../src/lib/scheduler.ts) · [日历模型](../../src/lib/calendar/calendar-model.ts) · [ICS 接口](../../src/app/api/calendar/ics/route.ts)
- 已生成且全部步骤完成的计划可手动归档；`archived_at` 非空时不占学习计划名额；已全部完成但尚未归档的计划也不占名额。容量按“未归档且仍有未完成步骤，或尚无子任务”计算，仍保留在归档区供查阅，详情页只读且不进入今日排期，恢复后可继续编辑。归档时智能分析面板清除该计划的选中状态并隐藏其条目，服务端确认恢复后可重新选中并重排。`PATCH /api/tasks/:id/archive` 接收 `archived` 布尔值，返回 `archivedAt`。恢复与新建共用容量校验，由用户行事务锁保证并发不超额。部署前执行迁移 `0014_task_archive.sql`（`bun run db:migrate`）。[归档路由](../../src/app/api/tasks/%5Bid%5D/archive/route.ts) · [接口契约](../PRD.md#62-关键接口详解)
- 计划详情与子任务操作经任务接口持久化。改动排期或完成状态时，优先复用任务和日期模型，检查受影响视图是否仍一致。[任务查询](../../src/lib/db/queries/tasks.ts) · [任务详情 API](../../src/app/api/tasks/[id]/route.ts) · [子任务 API](../../src/app/api/tasks/[id]/subtasks/[subtaskId]/route.ts)
