import { afterEach, expect, mock, spyOn, test } from "bun:test";
import { NextRequest } from "next/server";
import * as auth from "@/lib/auth";
import { appAi } from "@/lib/ai-client";
import type { PlanningBrief } from "@/lib/ai/planning-brief";
import * as catalog from "@/lib/commerce/catalog";
import * as credits from "@/lib/commerce/credits";
import * as queries from "@/lib/db/queries";
import * as preferences from "@/lib/db/queries/learning-preferences";
import * as routing from "@/lib/db/queries/provider-routing";
import * as quota from "@/lib/membership/quota";
import * as recheck from "@/lib/resources/resource-recheck";
import * as library from "@/lib/resources/learning-library";
import * as reviews from "@/lib/resources/course-reviews";
import * as validator from "@/lib/resource-validator";
import * as search from "@/lib/tavily";
import * as usageLog from "@/lib/usage-log";
import { POST } from "./route";

afterEach(() => mock.restore());

function simulateRoute(goal: string, paid: boolean, useLearningHistory = false) {
  const taskId = crypto.randomUUID();
  const userId = crypto.randomUUID();
  const task = { id: taskId, userId, title: goal, rawInput: goal, status: "draft", planningBrief: {} } as
    NonNullable<Awaited<ReturnType<typeof queries.getTaskById>>>;
  spyOn(auth, "requireAuth").mockResolvedValue({ ok: true, userId, user: { id: userId, useLearningHistory } } as
    Awaited<ReturnType<typeof auth.requireAuth>>);
  spyOn(catalog, "commerceEnabled").mockReturnValue(paid);
  spyOn(catalog, "paymentProvider").mockReturnValue("alipay");
  spyOn(queries, "getTaskById").mockResolvedValue(task);
  spyOn(queries, "savePlanningBrief").mockImplementation(async (_id, _user, brief) => {
    task.planningBrief = brief;
  });
  const replace = spyOn(queries, "replaceSubtasks").mockImplementation(async (_id, items) =>
    items as Awaited<ReturnType<typeof queries.replaceSubtasks>>);
  spyOn(queries, "getScheduledTasksByUser").mockResolvedValue([]);
  spyOn(queries, "createNotification").mockImplementation(async () => { throw new Error("通知已禁用"); });
  spyOn(recheck, "syncTaskResourceChecks").mockResolvedValue(undefined);
  spyOn(routing, "readProviderOrderForAnalysis").mockResolvedValue({ models: null, search: null });
  const resolve = spyOn(search, "resolveResources").mockResolvedValue([]);
  const published = spyOn(reviews, "publishedCourses").mockResolvedValue([]);
  const collect = spyOn(library, "collectSearchResources").mockResolvedValue({ excluded: new Set(), ratings: new Map() });
  const checkQuota = spyOn(quota, "checkAiUsageQuota").mockResolvedValue({ allowed: true, current: 0, limit: 3, tier: "free" });
  const increment = spyOn(quota, "incrementAiUsage").mockResolvedValue(undefined);
  const reserve = spyOn(credits, "reserveAiCredit").mockResolvedValue("local-reservation");
  const settle = spyOn(credits, "settleAiCredit").mockResolvedValue(undefined);
  const messages: string[] = [];
  const replies: unknown[] = [];
  const chat = spyOn(appAi, "chat").mockImplementation((async (params: Parameters<typeof appAi.chat>[0]) => {
    messages.push(String(params.messages.at(-1)?.content));
    const reply = replies.shift();
    if (!reply) throw new Error("未为此阶段提供模拟输出");
    return (async function* () {
      yield { choices: [{ delta: { content: JSON.stringify(reply) } }] };
    })();
  }) as typeof appAi.chat);
  const post = (answers?: Record<string, string>) => POST(new NextRequest(`https://local.test/api/tasks/${taskId}/analyze`, {
    method: "POST", headers: { "content-type": "application/json", "x-real-ip": taskId },
    body: JSON.stringify({ answers }),
  }), { params: Promise.resolve({ id: taskId }) });
  return { post, task, checkQuota, increment, reserve, settle, messages, replies, chat, replace, resolve, collect, published };
}

function planReplies(title: string, hours: number, days: number) {
  return [
    { task_name: title, estimated_total_hours: hours },
    { search_intents: [] },
    { subtasks: [
      { title: `${title}初稿`, description: "完成可检查的初稿", start_day: 0, duration_days: days, bloom_level: 2, deep_work_hours: 1 },
      { title: `${title}交付`, description: "检查并提交成果", start_day: days, duration_days: days, bloom_level: 3, deep_work_hours: 1.5 },
    ] },
    { pass: true },
  ];
}

test("模糊作业目标先免费追问，保留期限，回答影响原任务的规划输入和结果", async () => {
  for (const fixture of [
    { topic: "统计报告", context: "已有数据，每周 4 小时", hours: 6, days: 2 },
    { topic: "编程项目", context: "零基础，每周 12 小时", hours: 12, days: 4 },
  ]) {
    const sim = simulateRoute("一个月完成四个大作业", true);
    try {
      const response = await sim.post();
      expect(response.status).toBe(200);
      const draft = await response.json() as { kind: string; questions: string[]; brief: PlanningBrief };
      expect(draft.kind).toBe("clarification");
      expect(draft.questions).toHaveLength(2);
      expect(draft.brief.targetDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(sim.chat).not.toHaveBeenCalled();
      expect(sim.reserve).not.toHaveBeenCalled();
      expect(sim.replace).not.toHaveBeenCalled();
      expect(sim.collect).not.toHaveBeenCalled();

      sim.replies.push(...planReplies(fixture.topic, fixture.hours, fixture.days));
      const continued = await sim.post({ [draft.questions[0]]: fixture.topic, [draft.questions[1]]: fixture.context });
      expect(continued.status).toBe(200);
      expect(await continued.json()).toMatchObject({ kind: "plan", result: {
        taskName: fixture.topic, rawInput: "一个月完成四个大作业", totalDays: fixture.days * 2,
        planningBrief: { targetDate: draft.brief.targetDate },
      } });
      for (const message of sim.messages) {
        expect(message).toContain(fixture.topic);
        expect(message).toContain(fixture.context);
      }
      expect(sim.messages[2]).toContain(draft.brief.targetDate!);
      expect(sim.reserve).toHaveBeenCalledTimes(1);
      expect(sim.settle).toHaveBeenCalledTimes(1);
      expect(sim.settle).toHaveBeenCalledWith("local-reservation", true);
    } finally {
      mock.restore();
    }
  }
});

test("学习建议仅用于规划，保留有效学习方式并忽略未知值", async () => {
  const sim = simulateRoute("给 Python 命令行记账工具添加分类汇总和导出测试", false, true);
  const hints = spyOn(preferences, "personalLearningHints").mockResolvedValue(["多次表示喜欢看视频"]);
  const replies = planReplies("完成记账工具", 6, 2);
  Object.assign(replies[2].subtasks![0], { learning_method: "video" });
  Object.assign(replies[2].subtasks![1], { learning_method: "unknown" });
  sim.replies.push(...replies);
  expect((await sim.post()).status).toBe(200);
  expect(hints).toHaveBeenCalledTimes(1);
  expect(sim.messages.slice(0, 2).join(" ")).not.toContain("多次表示喜欢");
  expect(sim.messages[2]).toContain("多次表示喜欢看视频");
  expect(sim.replace.mock.calls[0][1].map((item) => item.learningMethod)).toEqual(["video", null]);
});

test("免费额度查询暂时失败后原任务可立即重试，明确目标直接出计划", async () => {
  const hints = spyOn(preferences, "personalLearningHints").mockResolvedValue([]);
  const sim = simulateRoute("给 Python 命令行记账工具添加分类汇总和导出测试", false);
  sim.checkQuota.mockRejectedValueOnce(new Error("模拟数据库短暂断开"));
  sim.replies.push(...planReplies("完成记账工具", 6, 2));
  const failure = await sim.post().then((response) => response.status, (error: Error) => error.message);
  const retried = await sim.post();
  expect([failure, retried.status]).toEqual([503, 200]);
  expect(await retried.json()).toMatchObject({ kind: "plan" });
  expect(sim.chat).toHaveBeenCalledTimes(4);
  expect(hints).not.toHaveBeenCalled();
  expect(sim.increment).toHaveBeenCalledTimes(1);
});

test("HTTP 200 的已结课和状态未知课程均不进规划提示词，重编号只绑定可用链接", async () => {
  const sim = simulateRoute("两周内完成英语语言学概论第一章十分钟课堂展示", false);
  const urls = ["https://www.icourse163.org/course/NEU-2018", "https://www.icourse163.org/course/NEU-unknown",
    "https://www.icourse163.org/course/NEU-current"];
  sim.resolve.mockResolvedValue(urls.map((url) => ({ title: "英语语言学概论", url, type: "link", trust_level: "verified" })));
  const validate = validator.validateResources;
  const pages = ["第 4 次开课 当前开课已结束 老师已关闭该学期，无法查看", "第 5 次开课", "正在开课"];
  spyOn(validator, "validateResources").mockImplementation((rows) =>
    validate(rows, async (url) => new Response(pages[urls.indexOf(String(url))])));
  const replies = planReplies("准备课堂展示", 6, 2);
  Object.assign(replies[2].subtasks![0], { resource_indices: [0] });
  sim.replies.push(...replies);
  const res = await sim.post();
  expect(await res.json()).toMatchObject({ kind: "plan" });
  expect(sim.messages.join(" ")).not.toContain(urls[0]);
  expect(sim.messages.join(" ")).not.toContain(urls[1]);
  expect(sim.messages.join(" ")).toContain(urls[2]);
  expect(JSON.parse(sim.replace.mock.calls[0][1][0].resources!)).toMatchObject([{ url: urls[2] }]);
});

test("外部检索为空时仍可核验精选课程，按本人评价调整后绑定到计划步骤", async () => {
  const sim = simulateRoute("两周内完成线性代数第一章十分钟课堂展示", false);
  const url = "https://ocw.mit.edu/courses/18-06sc-linear-algebra-fall-2011/";
  const validate = validator.validateResources;
  spyOn(validator, "validateResources").mockImplementation((rows) =>
    validate(rows, async () => new Response("Linear Algebra Problem Sets")));
  sim.collect.mockResolvedValue({ excluded: new Set(), ratings: new Map([[url, "too_hard"]]) });
  const replies = planReplies("准备课堂展示", 6, 2);
  Object.assign(replies[1], { search_intents: [{ query: "线性代数" }] });
  Object.assign(replies[2].subtasks![0], { resource_indices: [0] });
  sim.replies.push(...replies);
  expect(await (await sim.post()).json()).toMatchObject({ kind: "plan" });
  expect(sim.messages.join(" ")).toContain(url);
  expect(JSON.parse(sim.replace.mock.calls[0][1][0].resources!)).toMatchObject([
    { url, recommendation_tier: "B", study_material: true },
  ]);
});

test("人工收录的课程按关键词参与规划，和相同的搜索结果只核验一次", async () => {
  const sim = simulateRoute("两周内完成会计学第一章十分钟课堂展示", false);
  const url = "https://www.icourse163.org/course/TEST-987123";
  sim.published.mockResolvedValue([{ title: "基础会计学", url, tags: ["会计入门"],
    language: "zh", level: "beginner", markers: [], refs: [] }]);
  sim.resolve.mockResolvedValue([{ title: "搜索标题", url, type: "link", trust_level: "verified" }]);
  const validate = validator.validateResources;
  const check = spyOn(validator, "validateResources").mockImplementation((rows) =>
    validate(rows, async () => new Response("正在开课")));
  const replies = planReplies("准备课堂展示", 6, 2);
  Object.assign(replies[1], { search_intents: [{ query: "会计入门" }] });
  Object.assign(replies[2].subtasks![0], { resource_indices: [0] });
  sim.replies.push(...replies);
  expect(await (await sim.post()).json()).toMatchObject({ kind: "plan" });
  expect(check.mock.calls[0][0]).toHaveLength(1);
  expect(JSON.parse(sim.replace.mock.calls[0][1][0].resources!)).toMatchObject([
    { url, title: "基础会计学", recommendation_tier: "B" },
  ]);
});

test("验证后收集未选入计划的资源，采集异常不影响交付与结算", async () => {
  const sim = simulateRoute("给 Python 命令行记账工具添加分类汇总和导出测试", true);
  const item = { title: "Python", type: "link", url: "https://example.org/doc", trust_level: "verified" } as const;
  sim.resolve.mockResolvedValue([item]);
  const validate = validator.validateResources;
  spyOn(validator, "validateResources").mockImplementation((rows) => validate(rows, async () => new Response("文档")));
  sim.collect.mockRejectedValueOnce(new Error("模拟资源库不可用"));
  sim.replies.push(...planReplies("完成记账工具", 6, 2));
  const response = await sim.post();
  expect(response.status).toBe(200);
  expect(sim.collect).toHaveBeenCalledWith(sim.task.userId, [expect.objectContaining({ url_status: "ok" })]);
  expect(sim.replace.mock.calls[0][1].every((step) => step.resources === null)).toBe(true);
  expect(sim.settle).toHaveBeenCalledWith("local-reservation", true);
});

test("流式用量按模型调用聚合，不随 SSE 片段重复写库", async () => {
  const sim = simulateRoute("给 Python 命令行记账工具添加分类汇总和导出测试", false);
  const record = spyOn(usageLog, "recordUsage").mockImplementation(() => {});
  sim.replies.push(...planReplies("完成记账工具", 6, 2));
  sim.chat.mockImplementation((async () => {
    const reply = sim.replies.shift();
    if (!reply) throw new Error("未为此阶段提供模拟输出");
    const text = JSON.stringify(reply);
    return (async function* () {
      for (let offset = 0; offset < text.length; offset += 4) {
        yield {
          choices: [{ delta: { content: text.slice(offset, offset + 4) } }],
          usage: { prompt_tokens: 100, completion_tokens: offset + 4, cached_tokens: 20 },
        };
      }
    })();
  }) as typeof appAi.chat);

  const response = await sim.post();
  expect(response.status).toBe(200);
  expect(sim.chat).toHaveBeenCalledTimes(4);
  expect(record).toHaveBeenCalledTimes(4);
  expect(record.mock.calls[0][0].usage).toEqual({ promptTokens: 100, cachedTokens: 20, completionTokens: expect.any(Number) });
});
