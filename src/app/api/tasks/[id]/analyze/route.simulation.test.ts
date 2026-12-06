import { afterEach, expect, mock, spyOn, test } from "bun:test";
import { NextRequest } from "next/server";
import * as auth from "@/lib/auth";
import { appAi } from "@/lib/ai-client";
import type { PlanningBrief } from "@/lib/ai/planning-brief";
import * as catalog from "@/lib/commerce/catalog";
import * as credits from "@/lib/commerce/credits";
import * as queries from "@/lib/db/queries";
import * as routing from "@/lib/db/queries/provider-routing";
import * as quota from "@/lib/membership/quota";
import * as recheck from "@/lib/resources/resource-recheck";
import * as search from "@/lib/tavily";
import { POST } from "./route";

afterEach(() => mock.restore());

function simulateRoute(goal: string, paid: boolean) {
  const taskId = crypto.randomUUID();
  const userId = crypto.randomUUID();
  const task = { id: taskId, userId, title: goal, rawInput: goal, status: "draft", planningBrief: {} } as
    NonNullable<Awaited<ReturnType<typeof queries.getTaskById>>>;
  spyOn(auth, "requireAuth").mockResolvedValue({ ok: true, userId, user: { id: userId } } as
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
  spyOn(search, "resolveResources").mockResolvedValue([]);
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
  return { post, task, checkQuota, increment, reserve, settle, messages, replies, chat, replace };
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

test("免费额度查询暂时失败后原任务可立即重试，明确目标直接出计划", async () => {
  const sim = simulateRoute("给 Python 命令行记账工具添加分类汇总和导出测试", false);
  sim.checkQuota.mockRejectedValueOnce(new Error("模拟数据库短暂断开"));
  sim.replies.push(...planReplies("完成记账工具", 6, 2));
  const failure = await sim.post().then((response) => response.status, (error: Error) => error.message);
  const retried = await sim.post();
  expect([failure, retried.status]).toEqual([503, 200]);
  expect(await retried.json()).toMatchObject({ kind: "plan" });
  expect(sim.chat).toHaveBeenCalledTimes(4);
  expect(sim.increment).toHaveBeenCalledTimes(1);
});
