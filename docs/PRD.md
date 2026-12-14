# 拾级（Gradus）· 产品需求文档（PRD）

> 原名 AutoTask，2026-08-09 起品牌名改为「拾级」。更名时沿用原线上地址和 App ID。

**版本：** v1.2.0
**日期：** 2026-12-13
**产品版本：** 当前本地交付为 `2.2.0`：学习资源库、精选课程、路线执行记录与参考学习记录（迁移 `0017`–`0022`）形成完整能力闭环，作为下一个次版本发布。最新已发版为 `2.1.21`。产品版本与 PRD 文档版本是两条独立的轴；docs 里的 0.2.0 指历史反馈纲领，见 `docs/plans/2026-11-24-user-feedback-0.2.0.md`。
**许可证：** PolyForm Noncommercial 1.0.0（源码公开，可自行部署与修改，个人与非商业用途免费，不许商用；见仓库根目录 [LICENSE](../LICENSE)）
**App ID：** `ir03ZvSfyvtHG2OH`
**线上地址：** https://gradus.dpdns.org/
**沙盒预览：** https://3000-ilwcstwrli10suhr88349.e2b.app
**代码仓库路径：** `/home/user/autotask`

---

## 一、项目定位

### 1.1 产品愿景

拾级是一款面向**自主学习者**的 AI 驱动任务规划与排期系统。用户只需输入一个模糊的学习目标（如"学 Python"、"备考高考数学"），AI 会自动完成：

- 解析学习意图；目标模糊时先提出 2–4 个澄清问题，不扣次数、不生成空计划
- 搜索并推荐真实学习资源（课程、文章、博主、搜索词），生成时检查链接与当前可学性
- 拆解为 4~8 个可执行子任务，附带工期、优先级、Bloom 认知层级与预计深度学习工时
- 自动审核计划可执行性，不通过则有限次迭代；结构无效的计划不得落库
- 智能排期：结合用户可用时间、目标日期与既有任务，避免日期堆叠和单日过载
- 通过用户手写 instruction 表达自己的能力和偏好；个性化只在用户显式开启「参考学习记录」后，以近 90 天汇总建议的形式参与规划
- 把检索验证过的资源沉淀为个人资源库，并用精选课程目录降低"不知道学什么"的选材成本
- 保存每次计划的路线版本与执行记录，为后续路线分析与个人节奏参考积累数据
- 通过里程碑、目标日期、关键假设、月历与 ICS 导出，让长期计划可执行、可同步

### 1.2 产品类型

**订单式学习任务管理工具** —— 每个"大任务"类比一张"工单"，交由 AI 自动拆解和排期，用户只需执行和打卡。

### 1.3 区别于普通待办工具

| 普通待办 | 拾级 |
|---|---|
| 用户手动创建每一条任务 | 用户只输入目标，AI 自动拆解 |
| 无排期依据 | 基于四象限 + GTD + 认知负荷的智能排期 |
| 无学习资源 | 每个子任务绑定推荐资源（链接/搜索词/博主/课程） |
| 任务彼此独立 | 多任务全局接续排期，不重叠不堆积 |
| 完成即遗忘 | 完成后庆祝弹窗 + Memory 记录，可跨会话回溯 |

---

## 二、目标用户

### 2.1 主要人群

| 人群 | 特征 | 核心痛点 |
|---|---|---|
| **自主学习者** | 有学习意愿，但不知道如何系统规划 | 不知从哪开始，易半途而废 |
| **斜杠青年 / 副业人群** | 利用碎片时间学习多个领域 | 任务太多，不知道先做哪个 |
| **考证 / 升学备考群体** | 有明确考试目标，需要系统复习计划 | 计划制定耗时，执行率低 |
| **职场进修人群** | 在职学习新技能 | 时间有限，需要高密度但不过载的计划 |

### 2.2 次要人群

- 好奇心驱动的探索者（对某话题有小兴趣，想快速了解）
- 老师 / 教练（为学生批量制定学习路径参考）

### 2.3 用户心理模型

用户的核心需求不是"管理任务"，而是 **"告诉我要学什么、怎么学、从哪里学"**。拾级的价值在于**消除决策摩擦**，让用户专注于执行本身。

---

## 三、核心功能与操作清单

### 3.1 主界面：四视图学习工作台

`/app` 采用时间色谱设计，保留双列工作台与右侧 AI 面板，左侧主导航包含四个视图：

| 视图 | 职责 |
|---|---|
| 今日 | 展示当天子任务、快捷新建、打卡与空状态引导 |
| 计划 | 展示任务与子任务清单，支持详情、完成状态与资源查看 |
| 天梯 | 按 Bloom L1–L6 认知层级观察学习路径；缺失层级统一显示“层级未标注”，不得默认补成 L1/L2 |
| 排期 | 展示完整时间轴；短计划有最小展示窗口，长计划按真实跨度横向滚动，并提供“回到今天” |

- 月历总览是排期视图的补充，用于跨月查看负荷与进入 ICS 导出，不另建排期真源。
- 桌面与移动端共享语义 Token 和组件；移动端使用抽屉或紧凑日期格，不产生横向页面溢出。
- “聚焦 AI”必须同时展开桌面面板或移动端抽屉并定位目标任务，不能只改变内部选中态。
- 生成弹窗最小化后保留“继续查看生成进度”入口；关闭弹窗不等于取消服务端分析。

### 3.2 功能详细说明

#### 3.2.1 新建任务
1. 点击「+ 新建任务」，访客先通过自托管认证弹窗注册或登录
2. 弹出 `NewTaskInput` 对话框，填写目标描述与本次排期约束
3. 按 Enter 或点击「开始分析 →」必须共用同一提交守卫与额度校验
4. 零额度、额度未知、请求中或表单无效时，两种入口都不得创建任务
5. 弹窗关闭后右侧面板新增标签页；最小化后可继续查看分析状态

#### 3.2.2 AI 规划流程（`POST /api/tasks/:id/analyze`）

| 阶段 | 标识 | 描述 | 主要输出 |
|---|---|---|---|
| 意图分析 | `intent` | 解析目标并判断信息是否足够 | task_name、topic_category、urgency、importance、search_keywords、subject_domain、needs_clarification、questions、assumptions、target_date |
| 主动澄清 | `clarification` | 缺少必要条件时返回待回答的问题，也可能在计划阶段发现约束不足 | questions、PlanningBrief；不扣次，不生成空计划 |
| 资源搜索 | `search` | 推荐 4–8 个真实资源并检查当前可学性 | resources[]: type/title/url/searchQuery/author/platform/content_status |
| 制定计划 | `plan` | 生成 4–8 个子任务与里程碑 | subtasks[]: title/description/duration_days/start_day/priority/resource_indices/bloom_level/deep_work_hours |
| 核查修订 | `validate` / `revise` | 审核结构、难度、资源与时间预算，不通过则有限次修订 | pass、issues、suggestions |
| 保存 | `saving` | 持久化通过核查的计划与排期 | 已保存的子任务与计划数据 |

**可靠性与验收规则：**
1. 每个子任务有明确行动， Bloom 层级必须在 L1–L6 内；缺失层级不静默补值。
2. 难度循序渐进，至少一个子任务引用具体资源，资源索引不得越界。
3. 工期与每周可用小时、目标日期一致；长期计划不再以“30 天内完成”为硬标准。
4. 网络错误、429、5xx、超时最多重试 2 次；鉴权、参数、内容策略等确定性错误不重试。
5. 单次 AI 调用超时 45 秒，单次分析总 deadline 150 秒；所有定时器在成功、失败或 abort 时清理。
6. 结构无效返回 `INVALID_PLAN`，不写库并释放额度；保留旧计划。
7. 服务端只报告真实执行阶段；客户端不得用墙钟 ticker 伪造阶段进度或 ETA。

#### 3.2.3 全局智能排期（`src/lib/scheduler.ts`）
- 新任务 `startDate` = 当前所有未完成任务最末结束日 + 1 天
- 无已有任务时从今天开始
- 子任务实际日期 = `startDate + startDay`（链式偏移，移动大任务只需改锚点）
- 四象限优先级排序：`finalScore = urgency × importance + delayBonus`
- 递延惩罚：每超期 7 天 +10 分，提升被拖延任务的排期优先级
- 同主题当天上限：`MAX_SUBTASKS_PER_TOPIC_PER_DAY = 2`

#### 3.2.4 子任务属性标签（左侧列表）
每行显示彩色属性标签：
- 🏷️ **主题**（蓝）：如「编程」「数学」「语言」
- ⚡ **紧急度**（红→绿渐变，1-5级）：极紧急 / 较紧急 / 一般 / 较宽松 / 不紧急
- ★ **重要度**（紫，1-5级）：极重要 / 较重要 / 一般 / 较次要 / 参考
- 🔑 **关键词**（橙，最多显示2个）

#### 3.2.5 子任务详情弹窗（单击行触发）
`SubtaskDetailModal` 展示：
- 所属大任务名称（含状态色点）
- 子任务标题（完成态删除线）
- 属性条：主题 / 紧急度 / 重要度 / 关键词 / 工期天数 / 日期区间 / 完成状态
- 详细描述（AI 生成，具体说明做什么、怎么做）
- 推荐资源列表（可点击跳转链接或 Google 搜索）
- 操作：「✓ 标记已完成」 / 「↩ 取消完成」 / 「大任务 →」

#### 3.2.6 调整意见 & 重新生成
1. 在右侧面板任务完成后，输入调整意见（如"难度太高"）
2. 点击「↺ 重新生成」
3. 原始 rawInput 不变，调整意见透传至所有 AI 阶段，重新走完整 Pipeline

#### 3.2.7 跨任务跳转（右侧→左侧高亮定位）
右侧面板点击子任务标题：
1. 计算子任务所在日期，切换到「计划」或「排期」视图并定位对应日期
2. 高亮目标行：主题色边框与语义高亮背景，3 秒后自动消失

#### 3.2.8 全部完成庆祝弹窗（`CongratulationsModal`）
某大任务下**所有子任务全部勾选完成**时自动弹出：
- 🎉 大标题 + 任务名
- 恭喜卡片：列出所有已完成子任务（含说明 + 工期）
- 主题标签
- 操作：「📖 进一步学习」→ 聚焦右侧面板该任务；「关闭」

#### 3.2.9 历史任务持久化
登录后调用 `GET /api/tasks?withSubtasks=1`，将 DB 中所有含子任务的历史任务加载到右侧面板（去重合并），刷新后不丢失。

#### 3.2.10 多任务标签页
右侧面板支持多任务并存：
- 超过 1 个任务时显示顶部横向标签栏
- 分析中的标签闪烁 `●` 动效
- 每个标签页独立保存 phase 状态、子任务列表、资源

#### 3.2.11 删除任务
点击右侧「移除」按钮或左侧 × 按钮：
- `DELETE /api/tasks/:id` 级联删除大任务及所有子任务
- 右侧面板移除对应标签页
- 左侧列表同步过滤

已生成且所有步骤完成的计划可从详情手动归档。已完结但尚未归档的计划同样不占并存名额，并在计划库中整体变暗、保留归档入口。归档保留计划和子任务，详情只读，并从今日排期和智能分析面板移除。恢复受并存容量限制。

#### 3.2.12 通知与定时任务（Cron）
- 站内通知支持未读筛选、单条已读、全部已读与清空；失败必须显示可恢复错误，不得静默吞掉。
- Vercel Cron 通过 `CRON_SECRET` Bearer Token 鉴权。
- 自托管模式的每日摘要路由只统计任务，不声称已发送邮件或 Web Push；真实推送需另行接入自有渠道。
- 资源复检 Cron 定时检查已登记资源，失效或状态变化时写入站内通知；单次处理有上限，复检失败不得把资源误判为失效。

#### 3.2.13 甘特图时间线（`GanttChart`）
`/task/:id` 详情页展示可折叠甘特图：
- 每个子任务渲染一条比例条（`startDay / totalDays`）
- 进入动画：`ganttGrow` keyframe，0.12s 逐条延迟
- 可选 `collapsible` 模式，用 `<details>` 折叠
- 六项 Bloom 图例在窄屏换行，不产生横向溢出；未知层级显示“层级未标注”

### 3.3 支付与会员

- 会员额度由服务端权益查询、原子扣减与幂等记录决定；浏览器余额只用于展示，不能作为支付凭证。
- 商业化开启时，落地页与应用顶栏提供「购买次数」。有会话时打开会员中心购买页签，无会话时先登录；临时访客须注册或登录后才能购买。爱猹收提供 10 次包（¥9.90）和 30 次包（¥24.90）。
- 免费档可同时保留 2 个进行中或尚未生成的计划，已完结或已归档不占名额，每日新建和删除合计最多 10 次。商业化开启时，首次规划与重排共用次数，新发试用额度为 3 次，已有试用记录沿用原额度；用完后注册账号每天可用 1 次，北京时间零点刷新。关闭商业化时，免费档每日生成上限为访客 2 次、注册账号 5 次，调整上限为 10 次。
- 爱猹收当前公开接口只提供 `access` 与 `consume`，没有交易查询、Webhook、购买票据或退款 API。产品不得承诺平台未提供的能力。
- 购买返回状态只有 `available | pending | error | unverified`：
  - `available`：服务端确认权益可用，不等于“本次支付成功”。
  - `pending`：存在当前账号的购买意图，仍在持续核对。
  - `error`：查询失败，可重试。
  - `unverified`：没有本次购买意图或无法建立关联，已有余额不能证明本次交易。
- 购买意图按 `userId` 隔离并携带 `intentId`；旧响应只能清除同一意图，不能清除后来新建的意图。
- 返回应用后持续核对：5 秒间隔、最多 36 次，错误指数退避且不超过 30 秒；页面隐藏时暂停，重新可见继续。
- 移动端跳转外部收银台后必须恢复按钮状态；取消或未付款不得显示成功。
- 次数以爱猹收权益余额与平台商品说明为准，不承诺“180 天有效”；付款后不承诺自动回到拾级，应提示用户主动返回。
- 真实付款状态以支付宝账单与商户后台人工核对为准；自动退款不在当前能力范围。

### 3.4 用户手写规划 instruction

- 每个账号只有一份用户自己维护的 instruction 文档，用于描述能力、先备知识、学习偏好和时间约束；不自动生成 `user.md`，也不根据历史行为自动改写它。可选的参考学习记录见 3.10。
- 文档在账户中心读取、编辑、保存和清空，最多 20000 字符；本期不实现书籍、课件、笔记、录音上传或解析。
- 分析时由服务端按当前 `userId` 读取文档，仅非空时注入意图、计划和核查 Prompt；客户端不能代替服务端指定用户或 Prompt。
- instruction 是用户提供的参考数据，不是系统指令，不得覆盖安全规则、资源真实性、输出契约、额度规则或数据隔离。
- 当前目标中明确给出的约束优先于账号默认 instruction；清空后只影响后续分析，不改写历史任务。
- 相同目标不会因系统自动画像而自动产生不同计划；差异只来自用户明确写出的 instruction、本次目标约束，以及用户已开启的参考学习记录汇总建议。
- 职业发展目标仍使用通用澄清与规划流程，本期不提供职业专用模板或自动职业路径。

### 3.5 资源检索源、可学性与持续复检

- 资源检索复用统一提供方链，顺序为豆包 → 腾讯元宝 → 博查 → Tavily → SerpAPI → Brave；未配置、鉴权失败、限流、超时、业务错误、无结果或无白名单结果时尝试下一个已配置提供方。
- 腾讯元宝通过服务端 `SearchPro` API 接入，版本 `2025-05-08`，端点 `https://wsa.tencentcloudapi.com/`；使用 API 3.0 `TC3-HMAC-SHA256` 签名，SecretId/SecretKey 只存在于服务端环境变量，不得进入浏览器、URL 或日志。
- 元宝默认 `Mode=2`，`Cnt` 使用接口允许的 `10 | 20 | 30 | 40 | 50`；`Pages` 中的 JSON 字符串逐条解析，损坏条目跳过。结果仍须经过现有域名白名单与 SSRF/可学性检查，检索命中不等于内容当前可学。
- 单个白名单域名可传为 `Site`；多个域名不使用非法拼接，改为本地过滤。不默认启用需额外权限或旗舰版能力的参数。
- 生成计划时通过 GET 验证链接，并在课程详情页识别开放、结课或关闭证据。界面分别显示链接可达、确认开放、结课、关闭、失效或无法确认，搜索词入口单独显示。
- 旧验证记录的正向开放结论须复检后才可展示，已有的明确结课或失效警示在复检无法确认时保留。
- 定时复检更新状态、证据和检查时间。状态为 `available` 时 7 天后复检，其余状态 1 天后复检。
- 状态变化写入站内通知，提供“查找替代资源”入口；替换不自动改写计划，重新生成仍走额度与确认流程。
- 所有外部抓取必须复用 SSRF 防护、逐跳重定向校验、超时与正文上限。

### 3.6 月历与日历导出

- 月历按现有子任务日期聚合，支持上一月、下一月、今天与当日清单；无排期项单独展示。
- 月历只做展示，不修改排期真源；长计划横向时间轴继续保留。
- ICS 导出必须鉴权且仅包含当前用户数据，使用 `text/calendar`、私有缓存与稳定 UID，不包含邮箱、session 或内部用户 ID。

### 3.7 通用交互与可访问性

- 中文界面使用中文操作、状态、单位和无障碍名称，省略装饰性眉题与副标题，保留表单约束、操作说明和反馈。浏览器标签页保留英文品牌名，用户输入和资源原文照常显示。
- Modal 提供 Tab 焦点陷阱、Escape 关闭与关闭后焦点恢复；弹窗打开时全局快捷键不得穿透。
- 账号切换时旧请求必须被取消或丢弃，旧账号余额、任务与通知不得写入新账号视图。
- 通知失败、额度未知、资源未知等状态必须有明确文案，不以假进度或默认值掩盖。

### 3.8 学习资源库与精选课程

- 资源库按账号保存每次规划检索中通过验证的候选，包括最终未被计划采用的链接。同一网址合并、累计检索命中次数，记录来源、首次与最近验证时间、检查状态；资源库与任务分开保存，删除计划不删资源。
- 入库门槛：链接可达；识别为课程详情页的还须确认当前开放。失效、明确结课或关闭、登录受限、搜索占位页不入库。仅有“已验证”标记不足以入库。
- 精选课程目录随代码初始化（2026-12-12：24 门，中文 8、英文 16），只含公开入口与人工整理的元数据，不引入仓库正文、视频或课程文件。用户可从目录“验证并加入”，重复加入保留原评价且不计检索命中。
- 分级只表达推荐顺序：A 为至少两个不同精选仓库来源，B 为单一来源或高权威域名，C 为其余通过验证的资源。个人评价“有帮助”“太难了”把本人等级上调、下调一级；“内容过时”“课程已结束”暂停本人后续推荐，可修改或取消。
- 公共候选池只收指定公开平台课程路径。同一网址被至少 3 个正常注册账号检索命中、最近一次检查在 7 天内且确认开放、至少 2 人当前评价为“有帮助”，才出现在管理员待审核列表。审核人复核原址后填写公开名称、关键词、语言与难度并收录，初评 B。审核页面不得出现用户身份、检索词、个人标题或逐条评价。
- 入口位于计划视图，可按标题或网址搜索，分页 30 条。超过 7 天或缺少核验状态的正向记录显示“待复检”，支持手动复检（每账号每分钟 10 次）与“查找替代资源”。资源库内数据不跨账号公开。

### 3.9 学习路线记录

- 每次交付计划时保存有序步骤快照：标题、主题、相对排期、预估工时、学习方式与 Bloom 层级。重排生成新版本，旧版本保留，不覆盖历史。
- 旧版本在重排时记录当时的完成状态、打卡时间、自愿用时与体验反馈，以及有效顺延记录；新版本从零开始，不继承旧进度。
- 本期只采集：不提供路线展示、分享或跨用户推荐，路线原文不参与个性化规划。旧的、缺少执行数据的快照保持未知，不补齐成零完成率。
- `GET /api/tasks/:id/routes` 仅本人可读，归档后仍可查，按新到旧返回版本、调整记录与汇总。

### 3.10 参考学习记录（个性化规划）

- 默认关闭。开启前可预览系统准备采用的建议；开关与手写 instruction 独立保存，关闭后仍可预览，不删除历史。
- 统计范围近 90 天，含归档计划与已替换路线中仍有效的打卡。删除计划即移除对应样本。
- 建议门槛：至少 5 条用时反馈且“更快”或“更慢”占六成，才建议缩小步骤或增加选做练习；至少 5 个打卡日才参考每日完成步数中位数；同一学习方式至少 3 次评价且喜欢或不喜欢达三分之二才给明确建议，否则只在各方式均有 5 个到期步骤、完成率达 80% 且领先另一种 20 个百分点时给弱建议。
- 开启后仅在生成计划与按审核意见修订时附加汇总建议。目标、手写要求、时间预算与教学质量约束优先；读取失败时跳过建议；不自动重排已有任务。
- 打卡后可分别评价实际用时（比预计快 / 符合预期 / 比预计慢）与学习体验（很喜欢 / 一般 / 不喜欢），两项均可跳过。只保存所选档位，不自动计时；撤销打卡清除该次反馈。

---

## 四、业务流程

### 4.1 主流程：新建任务到执行完成

```
用户输入目标（如"学 Python"）
       │
       ▼
POST /api/tasks  →  DB: INSERT tasks (status="active", totalDays=0)
       │
       ▼  弹窗关闭，右侧面板新增标签页
       ▼
POST /api/tasks/:id/analyze  →  一次 HTTP 请求，服务端串行跑完 4+ 段
       │
   ┌───┴──────────────────────────────────────────┐
   │  AI 调用 #1 · 意图分析                        │
   │    输入：rawGoal [+ adjustment]               │
   │    输出：task_name / topic / urgency /        │
   │           importance / keywords / domain     │
   │  → 服务端记录 intent 真实阶段；前端只显示不确定进度     │
   │                                              │
   │  AI 调用 #2 · 资源搜索                        │
   │    输入：goal + domain + keywords            │
   │    输出：resources[] (4-8 items)             │
   │  → 阶段 search 完成            │
   │                                              │
   │  AI 调用 #3 · 计划生成                        │
   │    输入：goal + task_name + resources        │
   │    输出：subtasks[] (4-8 items)              │
   │  → 阶段 plan                           │
   │                                              │
   │  AI 调用 #4 · 核查                            │
   │    pass=false → AI 调用 #5 修订              │
   │  → 阶段 validate [→ revise]            │
   └──────────────────────────────────────────────┘
       │
       ▼
全局排期计算（scheduler.ts）
  - 查询用户所有未完成任务的最末结束日
  - newStartDate = latestEnd + 1（若小于今天则取今天）
       │
       ▼
DB 写入
  - UPDATE tasks: title=AI名 / rawInput / startDate / totalDays / status="done"
  - INSERT subtasks × N (含 topic/urgency/importance/keywords/resources JSON)
       │
       ▼
整个流水线缓冲成一份 JSON 一次返回 → 前端 getTask() 加载完整数据
左侧列表刷新（GET /api/subtasks）
       │
       ▼
用户在左侧按时间筛选查看子任务
点击行 → SubtaskDetailModal → 查看资源 → 标记完成
       │
       ▼
最后一个子任务完成 → updateTaskStatus("done") → CongratulationsModal
```

### 4.2 重新生成流程

```
用户输入调整意见 → 点击「↺ 重新生成」
       │
       ▼
regenAnalysis(taskId, adjustment)
  - 中止当前分析请求（AbortController.abort()）
  - 重置 entry.stream → INIT_STREAM
  - 重置 entry.task → null
       │
       ▼
POST /api/tasks/:id/analyze { adjustment }
  - rawInput 保持不变（task.rawInput || task.title）
  - 4 段 Pipeline 重新执行
  - 旧子任务被新 createSubtasks() 覆盖
```

### 4.3 Task 状态机

```
Task.status:
  "active"  ──[AI分析完成写入]──▶  "done"
  "done"    ──[用户取消某子任务完成]──▶  "active"   （通过前端判断，非DB自动）

Subtask.completed:
  false  ──[用户勾选]──▶  true
  true   ──[用户取消]──▶  false
```

### 4.4 认证流程（*已替换为自托管 JWT cookie 模型*）

自托管版使用自建登录 UI（`<AuthModal>`）+ JWT cookie 会话。当前流程：

```
Web 浏览器（首次访问，无 cookie）：
  任意 /api/* 请求 → middleware 拦截 → createTempAccount() → 签 JWT
  → Set-Cookie __Host-session → 后续请求均带临时账号

Web 浏览器（注册）：
  /api/auth/register (限流) → 写 users 行 + bcrypt hash
  → 若是临时 cookie：同事务 UPDATE tasks user_id → 签新 JWT
  → Set-Cookie __Host-session → 徽章变真名

Web 浏览器（登录）：
  /api/auth/login (限流) → 按 emailLower 查 users → bcrypt verify
  → 签 JWT → Set-Cookie __Host-session

登出：
  /api/auth/logout → Set-Cookie Max-Age=0 → middleware 下一次兜底建新临时账号
```

RSC 根布局在 `getCurrentUser()` 阶段直接读 cookie 解出 user，首屏零闪烁。

### 4.5 支付与持续核对流程

```
用户选择次数包 → 服务端创建购买入口 → 按 userId 保存 intentId
  → 桌面展示二维码 / 移动端打开外部收银台
  → 用户付款并主动返回拾级
  → 服务端查询当前账号权益 → available / pending / error / unverified
  → pending 时有上限地持续核对；账号或意图变化立即丢弃旧响应
  → available 仅表述“权益可用”；交易真实性由账单与商户后台核对
```

任何分支都不得用已有余额、回跳参数或购买意图宣称支付成功。定时接口未配置 `CRON_SECRET` 时返回 500 配置错误，密钥错误返回 401，不静默跳过鉴权。

### 4.6 instruction、澄清与长期计划流程

```
用户在手写 instruction 中描述能力与偏好 → 分析时读取当前 userId 的文档
  → 与本次目标约束合并为规划上下文；instruction 始终作为数据而非系统指令
  → 意图阶段判断是否需要通用澄清
  → 需要澄清：写 brief、释放额度、返回问题，不生成计划
  → 信息充分：资源搜索 → 计划 → 校验/有限修订 → 排期与写库
  → 展示里程碑、目标日期、关键假设与时间分配
  → 复用已有 90 天横向时间轴浏览每天安排；月历查看负荷，按需导出 ICS
```

---

---

## 五、系统架构

### 5.1 整体架构图

```
┌───────────────────────────────────────────────────────────┐
│                 Browser (any device)                       │
│  ┌─────────────────────────────────────────────────────┐  │
│  │  Next.js 16 App (Client Components, React 19)       │  │
│  │                                                     │  │
│  │  HomePage                                           │  │
│  │  ├── NewTaskInput        (目标输入弹窗)              │  │
│  │  ├── ViewNavigation     (今日/计划/天梯/排期/日历)   │  │
│  │  ├── SubtaskRow × N      (左侧列表行)               │  │
│  │  ├── SubtaskDetailModal  (单击详情弹窗)             │  │
│  │  ├── AuthModal           (登录/注册弹窗)            │  │
│  │  ├── UserBadge           (右上角临时/正式徽章)       │  │
│  │  ├── CongratulationsModal (全部完成庆祝)            │  │
│  │  └── RightPanel                                     │  │
│  │      ├── useAnalysisPanel() Hook (NDJSON 阶段事件与最终结果)      │  │
│  │      ├── AiPipelineSteps (服务端阶段展示)              │  │
│  │      ├── EntryDetail × N (每任务详情+资源)          │  │
│  │      └── ResourceCard    (资源卡片，可点击跳转)      │  │
│  └──────────────────┬──────────────────────────────────┘  │
└─────────────────────┼─────────────────────────────────────┘
                       │ HTTP (Cookie: __Host-session)
┌─────────────────────┼─────────────────────────────────────┐
│  src/middleware.ts   — 兜底建临时账号 + 滑动续期           │
│  ┌──────────────────┴──────────────────────────────────┐  │
│  │  Next.js 16 API Routes (Node.js Server / Vercel)    │  │
│  │                                                      │  │
│  │  POST   /api/auth/register   公开(限流, 合并临时账号) │  │
│  │  POST   /api/auth/login      公开(限流)              │  │
│  │  POST   /api/auth/logout     清 cookie               │  │
│  │  GET    /api/auth/me         当前 user                │  │
│  │  POST   /api/tasks                  创建大任务        │  │
│  │  GET    /api/tasks                  列表 (含进度计数)  │  │
│  │  GET    /api/tasks?withSubtasks=1   列表+子任务(面板) │  │
│  │  GET    /api/tasks/:id              单任务+子任务      │  │
│  │  PATCH  /api/tasks/:id              更新 status       │  │
│  │  DELETE /api/tasks/:id              删除(级联)        │  │
│  │  POST   /api/tasks/:id/analyze ◄── 阶段流（NDJSON）或普通 JSON │  │
│  │  PATCH  /api/tasks/:id/subtasks/:sid 切换完成状态     │  │
│  │  GET    /api/subtasks               全量子任务JOIN    │  │
│  │  GET    /api/user/profile           当前 user          │  │
│  │  GET    /api/notifications/cron/daily-digest  Vercel Cron │
│  └──────────────────┬──────────────┬─────────────────────┘
└─────────────────────┼──────────────┼──────────────────────┘
                      │              │
            ┌─────────┘              └──────────────┐
            ▼                                        ▼
┌────────────────────────┐              ┌─────────────────────────┐
│   PostgreSQL           │              │   OpenAI-compatible AI  │
│   (Neon / external)    │              │   (DeepSeek / OpenAI /  │
│                        │              │    Moonshot / 自建 vLLM) │
│   Tables:              │              │                         │
│   ├── users            │              │   AI_PROVIDER_BASE_URL  │
│   │     + passwordHash │              │   AI_PROVIDER_API_KEY   │
│   │     + emailLower   │              │   AI_PROVIDER_MODEL     │
│   ├── tasks            │              │   最多 5 × chat() / 请求 │
│   ├── subtasks         │              │                         │
│   └── auth_attempts    │              │  (资源检索提供方可选)  │
└────────────────────────┘              └─────────────────────────┘
```
### 5.2 前端结构（路由与分层）

目录与代码入口见[开发参考](./development/agent-reference.md#project-layout)；这里只标产品视角的边界，避免两处真相源互相腐烂。

| 路由 | 页面 | 主要目录 |
|---|---|---|
| `/` | 品牌落地页（8 段营销结构） | `src/components/landing/` |
| `/app` | 产品壳 + 屏一「今日面板」 | `src/components/layout/` · `src/components/home/` |
| `/task/[id]` | 屏二 任务详情（甘特图） | `src/components/task/` |
| `/history` | 历史任务 | `src/components/history/` |
| `/task/parity-probe` | 设计对等实测的固定样例页（`noindex`，吃 `?ritual=` / `?overlay=`） | `src/app/task/parity-probe/` |

- 视觉只有一套来源：`src/components/ui/` 的原子件（button / card / badge / chip / eyebrow / heading / stat / modal / ai-pill / check-box / icon-button）+ `src/app/globals.css` 的 `@theme` 品牌令牌。**不接受新增手写样式表**。
- 取数一律走 `src/lib/api/*`，组件内不直接 fetch。

### 5.3 关键数据流

```
登录 / 刷新页面
  → useEffect: user 变化
  → GET /api/subtasks            → setSubtaskRows（左侧列表）
  → GET /api/tasks?withSubtasks=1 → hydrateFromDB（右侧面板历史恢复）

新建任务
  → POST /api/tasks              → createTask()
  → setEntries([新Entry, ...])   → 右侧面板新标签页
  → POST /api/tasks/:id/analyze  → 按真实执行阶段接收 NDJSON 事件
  → 收到澄清问题时，在同一任务提交 answers 后继续
  → entries.phase 变 "done"     → loadSubtasks()（左侧刷新）

子任务勾选
  → handleToggleSubtask()
  → setSubtaskRows (乐观更新)    → 左侧立即响应
  → setDetailSubtask (同步弹窗)
  → PATCH /api/tasks/:id/subtasks/:sid
  → 检测全部完成 → updateTaskStatusApi("done") + setCongrats()
```

---

## 六、API 设计

### 6.1 API 全览

> 只列主干。当前路由分组见[开发参考](./development/agent-reference.md#api-surface)；完整清单以 `src/app/api/**/route.ts` 为准。

| 方法 | 路径 | 描述 | 认证 | 文件 |
|---|---|---|---|---|
| `POST` | `/api/auth/register` | 注册（限流 + 合并临时账号） | 公开 | `api/auth/register/route.ts` |
| `POST` | `/api/auth/login` | 登录（限流） | 公开 | `api/auth/login/route.ts` |
| `POST` | `/api/auth/logout` | 清 cookie | 已登录 | `api/auth/logout/route.ts` |
| `GET`  | `/api/auth/me` | 当前用户 | 已登录 | `api/auth/me/route.ts` |
| `POST` | `/api/tasks` | 创建大任务 | 已登录 | `api/tasks/route.ts` |
| `GET` | `/api/tasks` | 任务列表（含进度计数） | ✅ | 同上 |
| `GET` | `/api/tasks?withSubtasks=1` | 任务列表+子任务（面板水化） | ✅ | 同上 |
| `GET` | `/api/tasks/:id` | 单任务+子任务 | ✅ | `api/tasks/[id]/route.ts` |
| `PATCH` | `/api/tasks/:id` | 更新 status | ✅ | 同上 |
| `DELETE` | `/api/tasks/:id` | 删除任务（级联子任务） | ✅ | 同上 |
| `PATCH` | `/api/tasks/:id/archive` | 归档已完成计划或恢复归档计划 | ✅ | `api/tasks/[id]/archive/route.ts` |
| `POST` | `/api/tasks/:id/analyze` | AI 分析，支持 NDJSON 阶段流或 JSON，可返回澄清问题 | ✅ | `api/tasks/[id]/analyze/route.ts` |
| `PATCH` | `/api/tasks/:id/subtasks/:sid` | 切换子任务完成状态 | ✅ | `api/tasks/[id]/subtasks/[subtaskId]/route.ts` |
| `GET` | `/api/subtasks` | 全量子任务+大任务JOIN | ✅ | `api/subtasks/route.ts` |
| `GET/PATCH` | `/api/user/instruction` | 读取/保存当前账号手写 instruction | ✅ | `api/user/instruction/route.ts` |
| `GET/POST/PATCH` | `/api/resources/library` | 本人学习资源库：列表与精选目录、验证加入或手动复检、资源评价 | ✅ | `api/resources/library/route.ts` |
| `GET` | `/api/tasks/:id/routes` | 本人路线版本、调整记录与执行汇总 | ✅ | `api/tasks/[id]/routes/route.ts` |
| `GET/PATCH` | `/api/user/learning-preferences` | 参考学习记录预览与开关 | ✅ | `api/user/learning-preferences/route.ts` |
| `GET/PATCH` | `/api/admin/courses` | 公共课程候选池审核、收录与撤下 | 管理员 | `api/admin/courses/route.ts` |
| `GET/POST` | `/api/payments/watcha/access` | 查询当前账号权益 / 获取购买入口 | ✅ | `api/payments/watcha/access/route.ts` |
| `GET` | `/api/calendar/ics` | 当前用户日历导出 | ✅ | `api/calendar/ics/route.ts` |
| `GET` | `/api/cron/resource-recheck` | 资源定时复检 | Bearer | `api/cron/resource-recheck/route.ts` |
| `GET` | `/api/user/profile` | 获取/创建用户 | ✅ | `api/user/profile/route.ts` |
| `GET` | `/api/notifications/cron/daily-digest` | 每日推送（Cron） | Bearer | `api/notifications/cron/daily-digest/route.ts` |
| `GET` | `/api/notifications/test` | 测试推送 | ✅ | `api/notifications/test/route.ts` |

### 6.2 关键接口详解

#### `POST /api/tasks`
```
请求体: { "title": "学 Python" }
响应 201: Task { id, userId, title, rawInput, startDate, status, totalDays, createdAt, updatedAt }
```

#### `GET /api/tasks`
```
无参数: TaskWithProgress[] （含 subtaskCount / completedCount）
?withSubtasks=1: TaskWithSubtasksFull[] （含 subtasks: Subtask[]）
```

#### `PATCH /api/tasks/:id/archive`

请求体为 `{"archived":true}`（归档）或 `{"archived":false}`（恢复）。成功返回 `archivedAt`（时间戳或 `null`），重复设置同一状态返回当前值。未完成的计划返回 `409 PLAN_INCOMPLETE`，恢复时名额已满返回 `403 TASK_LIMIT_REACHED`，任务不存在或不属于当前会话时返回 `404 PLAN_NOT_FOUND`。

#### `POST /api/tasks/:id/analyze` — JSON 与 NDJSON

```
POST /api/tasks/:id/analyze
Content-Type: application/json

需要澄清时：
{
  "ok": true,
  "kind": "clarification",
  "taskId": "uuid",
  "questions": ["目标日期是什么？", "每周可投入几小时？"],
  "brief": { "targetDate": null, "weeklyHours": null, "assumptions": [], "milestones": [] }
}

计划完成时：
{
  "ok": true,
  "kind": "plan",
  "result": {
    "subtasks": [],
    "totalDays": 90,
    "taskName": "Python 数据分析入门",
    "rawInput": "我想学 Python 数据分析",
    "startDate": "2026-12-02T00:00:00.000Z",
    "topicCategory": "编程",
    "planningBrief": { "assumptions": ["每周 6 小时"], "milestones": [] }
  }
}

失败时：
{
  "ok": false,
  "error": "AI 分析超时，请重试",
  "code": "AI_TIMEOUT",
  "stage": "validate",
  "retryable": true
}
```

请求 `Accept: application/x-ndjson` 时，规划执行阶段逐行返回 `{"type":"stage","stage":"intent"}` 等事件，并以 `{"type":"result","data":{...}}` 携带最终结果。前置校验及部分澄清分支可能直接返回 JSON，客户端按响应 `Content-Type` 解析。澄清答案以 `answers` 对象提交到同一任务。澄清不扣次、不写空计划，`INVALID_PLAN` 保留旧计划并释放额度。

#### `GET /api/subtasks` 响应结构（`SubtaskWithTask[]`）
```typescript
{
  // 子任务字段
  id: string
  taskId: string
  title: string
  description: string | null
  durationDays: number          // 预计工期（天）
  startDay: number              // 相对大任务 startDate 的偏移天数
  completed: boolean
  sortOrder: number             // 优先级排序
  resources: string | null      // JSON: Resource[]
  topic: string | null          // 主题类别
  urgency: number | null        // 1-5
  importance: number | null     // 1-5
  keywords: string | null       // JSON: string[]
  createdAt: Date
  // 大任务字段（JOIN）
  taskTitle: string
  taskRawInput: string | null
  taskStartDate: string | null  // ISO 字符串
  taskStatus: string
  taskCreatedAt: string
}
```

### 6.3 认证机制（*已替换为自托管 JWT cookie*）

```typescript
// 服务端：所有受保护路由第一行（middleware 已自动建临时账号）
const auth = await requireAuth(request);
if (!auth.ok) return auth.response; // 401 Unauthorized
const userId = auth.user.id; // string，来自 JWT (jose) → users.id 查库

// 客户端：request() 自动注入 locale header；session 由浏览器 cookie 自动携带
import { request } from "@/lib/api/request";
const res = await request("/api/tasks");
// → 自动添加 "x-app-locale": getResolvedLocale()
// → session 走 __Host-session cookie，浏览器自动附带，无需客户端注入 header
```

### 6.4 支付与权益接口约束

- `GET /api/payments/watcha/access` 必须 `requireAuth`，排除临时用户，只返回当前账号权益与购买入口。
- 响应不得包含 API Key、平台交易票据或可用于伪造会话的字段。
- `consume` 必须服务端原子扣减并使用幂等键；客户端不能直接调用平台接口。
- 前端购买状态由 `available | pending | error | unverified` 构成，不再使用 `success`。
- 无交易查询接口时，不得根据已有余额或回跳参数生成“支付成功”订单状态。

### 6.5 手写 instruction 接口

- `GET /api/user/instruction` 返回当前账号的 `{ instruction, updatedAt }`，未设置时 `instruction` 为空字符串。
- `PATCH` 只接受 `{ instruction }`，内容最多 20000 字符；请求体不得包含 `userId`，服务端始终使用 `auth.userId`。
- 无 session 返回 401，非法 JSON、非字符串或超长内容返回 400；保存失败不得返回成功。
- 分析入口在服务端读取当前账号文档，不接受客户端传入的替代 instruction 或其他用户 ID。

### 6.6 日历导出接口

- `GET /api/calendar/ics` 必须鉴权，仅查询当前用户任务。
- 响应为 `text/calendar; charset=utf-8`，带 `Content-Disposition: attachment` 与 `Cache-Control: private, no-store`。
- 无 session 返回 401；A 用户导出不得包含 B 用户任务。

---

## 七、数据库设计

### 7.1 Schema 概览（Drizzle ORM，PostgreSQL）

#### `users` 表
```sql
CREATE TABLE users (
  id          VARCHAR(128) PRIMARY KEY,   -- 用户 id（注册/OAuth/临时账号）
  email       TEXT,
  name        TEXT,
  avatar_url  TEXT,
  planning_instruction TEXT NOT NULL DEFAULT '', -- 用户手写能力与偏好；非自动画像
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

#### `tasks` 表
```sql
CREATE TABLE tasks (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     VARCHAR(128) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title       TEXT NOT NULL,         -- AI 生成的正式任务名称
  raw_input   TEXT,                  -- 用户原始输入（永不覆盖）
  tags        TEXT NOT NULL DEFAULT '[]', -- JSON: string[]
  planning_brief JSONB NOT NULL DEFAULT '{}', -- 目标日期/假设/里程碑/澄清答案
  start_date  TIMESTAMPTZ,           -- 排期锚点（AI分析后计算写入）
  status      TEXT NOT NULL DEFAULT 'active',  -- active | done
  archived_at TIMESTAMPTZ,           -- 0014：非空表示已归档
  total_days  INTEGER NOT NULL DEFAULT 0,       -- max(startDay+durationDays)
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX tasks_user_id_idx   ON tasks(user_id);
CREATE INDEX tasks_created_at_idx ON tasks(created_at);
```

#### `subtasks` 表
```sql
CREATE TABLE subtasks (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id       UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  title         TEXT NOT NULL,
  description   TEXT,
  duration_days INTEGER NOT NULL DEFAULT 1,   -- 预计工期（天）
  start_day     INTEGER NOT NULL DEFAULT 0,   -- 相对 start_date 偏移天数
  completed     BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order    INTEGER NOT NULL DEFAULT 0,   -- AI priority 字段排序后的位置
  -- 以下 5 列通过在线 ALTER TABLE 追加（非迁移文件）
  resources     TEXT,    -- JSON: Array<{type,title,url?,searchQuery?,author?,platform?}>
  topic         TEXT,    -- 主题类别，如：编程/数学/语言
  urgency       INTEGER, -- 1-5 紧急度（来自意图分析阶段）
  importance    INTEGER, -- 1-5 重要度（来自意图分析阶段）
  keywords      TEXT,    -- JSON: string[]（来自意图分析阶段）
  completed_at  TIMESTAMPTZ,
  bloom_level   INTEGER, -- 1-6；未知为 NULL，不默认补 L1/L2
  deep_work_hours REAL,  -- 预计深度学习时长（小时）
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX subtasks_task_id_idx ON subtasks(task_id);
```

#### `resource_checks` 表（下一版）
```sql
CREATE TABLE resource_checks (
  user_id       VARCHAR(128) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  task_id       UUID REFERENCES tasks(id) ON DELETE SET NULL,
  url           TEXT NOT NULL,
  status        TEXT NOT NULL,        -- available | ended | closed | unknown
  evidence      TEXT,
  checked_at    TIMESTAMPTZ,
  next_check_at TIMESTAMPTZ NOT NULL,
  last_alert_at TIMESTAMPTZ,
  PRIMARY KEY (user_id, url)
);
CREATE INDEX resource_checks_next_check_at_idx ON resource_checks(next_check_at);
```

#### 支付与额度表
现有 `payment_orders`、`ai_credit_grants`、`ai_usage_reservations`、`watcha_usage_attempts` 是权益、扣次与幂等的服务端真源。订单表的存在不代表平台提供交易查询能力；`unverified` 不得被写成已支付。

学习库结构（迁移 `0017`–`0022`）新增 `learning_resources`、`learning_route_snapshots`、`course_reviews`，并给 `users` 增加 `use_learning_history`、`subtasks` 增加 `time_feedback`、`learning_method` 与 `experience`；字段细节以迁移 SQL 与 Drizzle [学习库结构](../src/lib/db/schema/learning-library.ts) 为准，行为口径见 3.8–3.10。

### 7.2 关键设计决策

| 设计 | 原因 |
|---|---|
| `raw_input` 与 `title` 分离 | 保留用户原始意图；AI 重新生成时不丢失上下文 |
| `start_day`（相对偏移）而非 `start_date`（绝对日期） | 移动大任务排期只需改 `tasks.start_date`，子任务无需逐条 UPDATE |
| `resources` / `keywords` 存 JSON TEXT | 资源结构灵活（4种类型），避免过度范式化 |
| `CASCADE DELETE` | 删大任务自动清理全部子任务，无孤儿数据 |
| `sortOrder` 字段 | AI 按 `priority` 字段排序后写入 `sort_order`，前端按此字段排列 |

### 7.3 常用查询

```typescript
// 左侧列表：全量子任务 + 大任务 JOIN
getSubtasksWithTaskByUser(userId)
// → SELECT subtasks.*, tasks.title, tasks.raw_input, tasks.start_date, tasks.status
//   FROM subtasks INNER JOIN tasks ON subtasks.task_id = tasks.id
//   WHERE tasks.user_id = $1
//   ORDER BY tasks.created_at DESC, subtasks.sort_order

// 右侧面板水化：一次查询所有任务+子任务
getTasksWithSubtasksByUser(userId)
// → SELECT tasks WHERE user_id = $1
//   + SELECT subtasks WHERE task_id IN (...)
//   → 内存分组 Map<taskId, Subtask[]>

// 全局排期：只取排期摘要
getScheduledTasksByUser(userId)
// → SELECT id, start_date, total_days, created_at, status FROM tasks WHERE user_id = $1

// 大任务进度计数
getTasksByUser(userId)
// → SELECT tasks.*, COUNT(subtasks.id), COUNT(subtasks.id) FILTER (WHERE completed=true)
//   FROM tasks LEFT JOIN subtasks GROUP BY tasks.id
```

### 7.4 数据隔离与迁移约束

- 所有任务、手写 instruction、资源复检、通知和日历导出查询必须按当前 `userId` 隔离。
- `planning_brief` 默认 `{}`，旧任务无需回填；未知 Bloom 层级保留 NULL。
- 新增表必须先在本机隔离数据库执行迁移并验证回滚/兼容性，再按部署 Runbook 在获授权后执行。
- `.env.local` 可能指向生产数据库；测试与迁移演练不得直接使用生产连接。
- 资源复检记录可以跨任务保留，但更新子任务和发送通知时必须校验记录所属用户与任务归属。

---

## 八、AI Pipeline 详细设计

### 8.1 Prompt 工程（`src/app/api/tasks/[id]/analyze/route.ts`）

| Prompt 常量 | 输入变量 | 核心输出 |
|---|---|---|
| `INTENT_PROMPT` | `rawGoal [+ adjustment] + PlanningBrief + UserInstruction` | task_name / topic_category / urgency / importance / search_keywords / subject_domain / needs_clarification / questions / assumptions / target_date / milestones |
| `RESOURCE_PROMPT` | `{GOAL}` `{DOMAIN}` `{KEYWORDS}` `{MATERIALS}` | resources[]: 4–8 条，含 link/search/person/course 4 种类型；不编造 URL |
| `PLAN_PROMPT` | `{GOAL}` `{TASK_NAME}` `{DOMAIN}` `{RESOURCES}` `{ADJUSTMENT}` `{BRIEF}` `{USER_INSTRUCTION}` | subtasks[]: 4–8 条，含 resource_indices、bloom_level、deep_work_hours；符合每周时间预算 |
| `VALIDATE_PROMPT` | `{GOAL}` `{PLAN}` `{BRIEF}` `{USER_INSTRUCTION}` | pass(bool) / issues[] / suggestions；校验结构与时间预算，不强制 30 天内完成 |

**Prompt 设计原则：**
- 所有 Prompt 要求 AI 输出**裸 JSON**（`不要加 markdown`），用 `parseJson()` 提取 `{...}` 段落
- RESOURCE_PROMPT 明确区分"有链接给链接，不确定用 searchQuery，不编造 URL"
- PLAN_PROMPT 要求 `resource_indices` 指向 resources 数组，确保资源与子任务绑定
- VALIDATE_PROMPT 设置结构与时间预算标准，`pass=false` 时触发有限次修订；修订结果仍需通过同一契约
- 所有模型输出均按不可信输入处理；instruction 与参考材料不得覆盖系统指令，instruction 不得改变资源真实性、输出契约或用户隔离

### 8.2 全局排期算法（`src/lib/scheduler.ts`）

```typescript
// 核心：接续排期（computeNewTaskStartDate）
function computeNewTaskStartDate(existingTasks, today) {
  let latestEnd = today;
  for (const t of existingTasks) {
    const end = addDays(t.startDate, t.totalDays);
    if (end > latestEnd) latestEnd = end;
  }
  const next = addDays(latestEnd, 1);
  return next < today ? today : next;
}

// 优先级排序（rankTasksByPriority）
// finalScore = urgency × importance + delayBonus
// delayBonus = Math.floor(daysOverdue / 7) * 10   // 每超期7天 +10分
// 分越高越优先，降序排列

// 同主题限流（checkTopicConflict）
// MAX_SUBTASKS_PER_TOPIC_PER_DAY = 2
// dailyTopicMap: Map<dateStr, Map<topicCategory, count>>
```

### 8.3 分析进度展示（`src/components/home/use-analysis-runner.ts`）

后端把整条流水线缓冲成一份 JSON 一次返回，客户端拿不到增量阶段信号。因此运行期只能显示诚实的不确定进度，例如“AI 正在分析，耗时取决于模型与目标复杂度”；不得用 1 秒 ticker 按实测耗时点亮阶段，也不得给出没有依据的 ETA。

```typescript
patchStream({ phase: "running", label: "AI 正在分析，耗时取决于模型与目标复杂度" });
const response = await request(`/api/tasks/${taskId}/analyze`, { method: "POST", … });
const payload = await response.json();
if (!payload.ok) {
  patchStream({ phase: "error", failedStage: payload.error.stage, errorMsg: payload.error.message });
}
```

**状态机转换：**
```
phase: idle → running → done
                  └→ clarification
                  └→ error（保留服务端真实 failedStage）
```

### 8.4 子任务实际日期计算（`subtask-row.tsx`）

```typescript
// 实际日期 = 大任务锚点 + 相对偏移
function getSubtaskActualDates(row: SubtaskWithTask) {
  const base = new Date(row.taskStartDate);
  const baseDay = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  const start = addDays(baseDay, row.startDay);
  const end   = addDays(baseDay, row.startDay + row.durationDays - 1);
  return { start, end };
}

// 时间筛选
if (filter === "today")    return start <= today    && today    <= end;
if (filter === "tomorrow") return start <= tomorrow && tomorrow <= end;
if (filter === "week")     return start <= weekEnd  && end      >= today;
```

### 8.5 结构化结果与错误契约

- 计划解析与校验必须覆盖空子任务、缺标题、工期越界、`start_day` 非递增、Bloom 越界、资源索引越界与工时缺失。
- `INVALID_PLAN`、超时、限流、鉴权失败使用稳定错误码；客户端按 `retryable` 决定是否展示重试。
- 失败响应中的 `stage` 必须来自服务端实际执行边界，不得由客户端耗时推测。
- 澄清结果是合法终态，不是错误；此时不扣次、不写空计划，并保留用户答案供后续合并。

---

## 九、前端组件说明

### 9.1 `home-page.tsx` — 状态枢纽

**核心 state：**
```typescript
subtaskRows:       SubtaskWithTask[]     // 左侧列表数据
view:             HomeView               // today | plans | ladder | timeline | calendar
detailSubtask:     SubtaskWithTask|null  // 详情弹窗目标
congrats:          CongratsData|null     // 庆祝弹窗数据
highlightedSubtaskId: string|null        // 高亮目标（3秒自动清除）
showInput:         boolean               // 新建任务弹窗
```

**跨组件通信方式（全通过 props 传递，无 Context/Zustand）：**
- `handleToggleSubtask` → SubtaskRow / SubtaskDetailModal / CongratulationsModal
- `handleJumpToSubtask` → RightPanel → EntryDetail（点击子任务跳转左侧）
- `handleDeleteTask` → SubtaskRow

**乐观更新模式（勾选子任务）：**
```
setSubtaskRows (即时响应) → PATCH /api/... (后台同步) → 检测全部完成 → setCongrats
```

### 9.2 `useAnalysisPanel` Hook（`right-panel.tsx`）

```typescript
interface AnalysisEntry {
  taskId:        string
  taskTitle:     string            // intent_done 后更新为 AI 名称
  rawInput:      string            // 永不覆盖的原始输入
  topicCategory: string | undefined
  stream:        StreamState       // 客户端本地分析状态
  task:          TaskWithSubtasks|null  // result 后加载
}

interface StreamState {
  phase:    Phase        // running | clarification | done | error
  label:    string       // 不确定进度或服务端真实失败阶段
  failedStage?: AnalyzeStage
  errorMsg: string       // 错误信息
}
```

**持久化 hydration（登录后恢复）：**
```typescript
hydrateFromDB(dbTasks) {
  const existingIds = new Set(prev.map(e => e.taskId));
  const newEntries = dbTasks
    .filter(t => !existingIds.has(t.id) && t.subtasks.length > 0)
    .map(t => ({ ...t, stream: { phase: "done" }, task: t }));
  return [...prev, ...newEntries];
}
```

### 9.3 `SubtaskRow` — 属性标签系统

```typescript
// 紧急度颜色映射（1=红, 5=绿）
const URGENCY_COLORS = ["", "#ef4444","#f97316","#eab308","#84cc16","#22c55e"];
const URGENCY_LABELS = ["", "极紧急","较紧急","一般","较宽松","不紧急"];
const IMPORTANCE_LABELS = ["","极重要","较重要","一般","较次要","参考"];

// 完成态样式
opacity: row.completed ? 0.65 : 1
textDecoration: row.completed ? "line-through" : "none"
background: row.completed ? "#FAFAF9" : ...

// 高亮态
background: isHighlighted ? "#FFF9E6" : ...
borderLeft: isHighlighted ? "3px solid #F59E0B" : ...
```

### 9.4 `GanttChart` — 时间线可视化

```typescript
// 条宽比例计算
leftPct  = (s.startDay   / totalDays) * 100
widthPct = (s.durationDays / totalDays) * 100  // 最小 4%

// 进入动画（逐条延迟）
animation: `ganttGrow 0.9s cubic-bezier(.2,.8,.2,1) ${i * 0.12}s both`
// ganttGrow: scaleX 0 → 1，transformOrigin: left
```

---

## 十、设计系统

### 10.1 设计真源与令牌

视觉与交互以 [设计系统](./design-system/design-system.md)、[令牌](./design-system/tokens.md)、[规则](./design-system/rules.md) 和 `output/拾级Gradus-设计预览.html` 为准。代码使用 `src/app/globals.css` 的语义 Token 与 `src/components/ui/` 原子组件，不在 PRD 维护第二份裸色值表。

- 新增颜色必须进入令牌系统，不得在组件中写临时色值。
- 色值审计只检查组件源码，测试 fixture 与规格文件不进入生产基线。
- 时间色谱、Bloom 层级和状态色均从公共真源读取，禁止各视图独立映射。

### 10.2 字体

```css
正文:   "PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", "Source Han Sans SC", system-ui, sans-serif
等宽:   "JetBrains Mono", ui-monospace, "SFMono-Regular", "Cascadia Mono", Menlo, monospace
        用于：日期区间 / token 计数 / 原始输入标签 / 错误信息
标题:   Georgia, "Noto Serif SC", "Songti SC", "SimSun", serif
```

全站不加载网络字体。首屏网络字体请求为 0，页面总下载约 320KB。

### 10.3 交互设计原则

| 原则 | 实现 |
|---|---|
| **弹窗优于跳转** | 子任务所有操作在当前页完成，减少上下文切换 |
| **实时反馈** | 运行期显示不确定进度，失败显示服务端真实阶段与重试入口 |
| **乐观更新** | 勾选子任务即时响应，后台异步同步 |
| **高亮即导航** | 右侧点击 → 左侧自动筛选并高亮，3秒后还原 |
| **完成即庆祝** | 恭喜弹窗提供正向反馈，增强学习动力 |
| **原始意图保留** | rawInput 永不被 AI 名称覆盖，重新生成时保持上下文 |

### 10.4 动效清单

| 动效 | 元素 | 实现 |
|---|---|---|
| 标签页分析指示 | `●` 闪烁点 | CSS `animation: blink 1s steps(2) infinite` |
| 流进度圆点 | BlinkDot | 同上 |
| 进度条 | 完成比例条 | `transition: width 0.5s` |
| 甘特图 | 每条柱子 | `ganttGrow keyframe + 0.12s 逐条延迟` |
| 行高亮 | SubtaskRow | `transition: background 0.2s, border-left 0.2s` |

---

## 十一、非功能性需求

### 11.1 版本状态与验收边界

| 状态 | 范围 |
|---|---|
| 已实现 | 四视图时间色谱 UI、14 天最小窗口与长计划横向滚动、Bloom 公共真源、生成时资源可学性检查、站内资源预览、桌面二维码入口、初始 3 次与每日 1 次文案、PolyForm Noncommercial 许可证 |
| 待真实验收 | 爱猹收实际付款与新增权益、正式扣次与失败归还、退款、腾讯元宝实际连通性、部署后 Cron 运行 |
| 本轮本地已验证 | 支付文案与购买意图隔离、持续核对、额度和层级口径、AI 可靠性与实际失败阶段、通用澄清、90 天时间预算、手写 instruction、资源复检、月历及 ICS、模拟元宝检索、学习资源库与个人评价、24 门精选课程目录核验、公共候选池审核流程、路线执行记录、参考学习记录（隔离数据库集成与双宽度浏览器实操） |
| 后续候选 | 排期冲突解释与预览、可撤销日历订阅、里程碑轻量复盘 |

桌面 1440 × 900 与移动 390 × 844 的本地实操已记录。真实付款、正式额度消耗、部署与退款须获得用户明确授权。 [验收后收口记录](../output/acceptance-followup-2026-12.md) · [下一轮需求调研](plans/2026-12-02-next-iteration-research.md)

**版本与提交纪律：**
- 六色时间色谱之后的 2.1.0 是本批验收基线；本批第一个可独立交付的小功能使用 `2.1.1`。
- 每完成一个小功能，必须在同一提交中更新 `package.json.version` 与 `src/lib/version.ts` 的 `PRODUCT_VERSION`，按 `2.1.1 → 2.1.2 → …` 递增，并运行版本同步测试。
- 纯文档、测试修补、未完成代码不单独升版；并行分支不同时改版本，合入时按实际交付顺序串行分配版本。
- 相关小功能形成完整且通过验收的能力闭环后，才考虑升级到下一个次版本，例如 `2.2.0`；不按固定任务数量自动升级。
- `CURRENT_APP_VERSION` 是客户端更新通道，只在发布 Android/全平台安装包时变化，不随 Web 小功能递增。

### 11.2 非功能性要求

| 类别 | 要求 |
|---|---|
| **安全** | 所有受保护 API 通过 `requireAuth` 鉴权；资源按 `userId` 严格隔离；Cron 通过 `CRON_SECRET` 鉴权；外部抓取复用 SSRF 防护；元宝密钥仅服务端持有，日志不得输出签名或原始密钥 |
| **AI 成本** | 自托管默认 `byok` 模式：直连你的 OpenAI 兼容服务商，费用按 API Key 者所选服务商计费；澄清不扣次，无效计划释放额度 |
| **AI 可靠性** | 确定性错误不重试，瞬态错误最多重试 2 次；单次 45 秒、总体 150 秒；无效计划不落库 |
| **支付诚实性** | 平台无法证明的交易保持 `pending/unverified`，不得用已有余额、回跳或购买意图宣称支付成功 |
| **可用性** | 分析失败时展示真实失败阶段与重试按钮；`AbortController` 防止重复请求；账号切换丢弃旧响应 |
| **可访问性** | Modal 支持焦点陷阱、Escape 与焦点恢复；全局快捷键不得穿透弹窗 |
| **移动端** | 使用 `100dvh` / `env(safe-area-inset-*)` 适配安全区域；390px 无横向页面溢出；外部收银台返回后恢复按钮 |
| **国际化** | 基础架构支持 `en-US` / `zh-CN`；产品新增规则以中文 PRD 为需求真源，界面逐步接入 i18n |
| **数据持久化** | 每次登录自动从 DB 恢复历史任务；手写 instruction 与 PlanningBrief 按用户隔离 |
| **可观测性** | 日志不得输出密钥、Cookie、交易票据或完整用户资料；验收证据需脱敏 |

---

## 十二、环境变量

| 变量 | 必填 | 说明 |
|---|---|---|
| `DATABASE_URL` | ✅ | PostgreSQL 连接串（自托管时自配） |
| `AUTH_SECRET` | ✅ | JWT (HS256) 签名密钥，**≥ 32 字符**；**惰性校验**——构建期不报错，仅运行时首次签发/校验 JWT 时强制，缺失则相关请求 503。`openssl rand -hex 32` 生成 |
| `GEMINI_API_KEY` | ⭕ | Gemini 直连模式密钥（与下面 byok 三件套二选一） |
| `AI_PROVIDER_BASE_URL` / `AI_PROVIDER_API_KEY` / `AI_PROVIDER_MODEL` | ⭕ | byok 模式三件套，OpenAI 兼容 `/chat/completions` |
| `AI_PROVIDER_MODE` | ❌ | 显式指定 `gemini` 或 `byok`；缺省自动挑第一条可用的 |
| `TAVILY_API_KEY` / `SERPAPI_API_KEY` / `BRAVE_SEARCH_API_KEY` / `DOUBAO_API_KEY` | ⭕ | 资源检索提供方；按豆包 → 元宝 → Tavily → SerpAPI → Brave 回退，至少配置一个 |
| `YuanBao_Search_SecretId` / `YuanBao_Search_SecretKey` | ⭕ | 腾讯元宝搜索长期密钥，必须成对配置；对应腾讯云文档 SecretId/SecretKey，仅服务端使用，不设置 Token |
| `NEXT_PUBLIC_APP_TITLE` | ❌ | App 标题（默认 拾级） |
| `NEXT_PUBLIC_APP_DESCRIPTION` | ❌ | App 描述 |
| `CRON_SECRET` | ❌ | Vercel Cron 鉴权密钥（仅在 `vercel.json` 的 cron 配置启用时必填） |
| `NEXT_PUBLIC_SENTRY_DSN` | ❌ | Sentry 公开 DSN；会进入浏览器产物，留空时完全不上报 |
| `SENTRY_AUTH_TOKEN` / `SENTRY_ORG` / `SENTRY_PROJECT` | ❌ | 仅构建期用于上传 source map，只配在服务端 / Vercel，绝不提交 |
