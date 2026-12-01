import { expect, mock, test } from "bun:test";
import { eq } from "drizzle-orm";
import { NextRequest } from "next/server";
import { appAi } from "@/lib/ai-client";
import { signSession } from "@/lib/auth/jwt";
import { db } from "@/lib/db/client";
import { aiCreditGrants, aiUsageReservations, subtasks, tasks, users } from "@/lib/db/schema";
import { POST } from "./route";

test.skipIf(process.env.GRADUS_PLANNING_INTEGRATION !== "1")(
  "澄清先保存草稿，先归还预留次数，回答后在原任务生成 90 天计划",
  async () => {
    const id = crypto.randomUUID();
    const taskId = crypto.randomUUID();
    const email = `${id}@local.test`;
    const goal = "想学编程";
    const previous = appAi.chat;
    const messages: string[] = [];
    const commerce = process.env.GRADUS_COMMERCE_ENABLED;
    const provider = process.env.GRADUS_PAYMENT_PROVIDER;
    const chat = mock(async function* () {
      yield { choices: [{ delta: { content: JSON.stringify({
        needs_clarification: true, questions: ["想做出什么作品？", "每周可投入几小时？"],
      }) } }] };
    });
    process.env.GRADUS_COMMERCE_ENABLED = "true";
    process.env.GRADUS_PAYMENT_PROVIDER = "alipay";
    appAi.chat = (async (params: Parameters<typeof appAi.chat>[0]) => {
      messages.push(String(params.messages.at(-1)?.content));
      return chat();
    }) as unknown as typeof appAi.chat;
    try {
      await db.insert(users).values({ id, email, emailLower: email, name: "Clarification test", passwordHash: "fixture", planningInstruction: "每个阶段提供可运行的示例" });
      await db.insert(tasks).values({ id: taskId, userId: id, rawInput: goal, title: goal });
      const cookie = await signSession({ sub: id, email, name: "Clarification test" });
      const response = await POST(new NextRequest(`https://local.test/api/tasks/${taskId}/analyze`, {
        method: "POST", headers: { cookie: `__Host-session=${cookie}`, "content-type": "application/json" }, body: "{}",
      }), { params: Promise.resolve({ id: taskId }) });
      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({ ok: true, kind: "clarification", taskId,
        questions: ["想做出什么作品？", "每周可投入几小时？"] });
      expect(chat).toHaveBeenCalledTimes(1);
      const [task] = await db.select().from(tasks).where(eq(tasks.id, taskId));
      const [grant] = await db.select().from(aiCreditGrants).where(eq(aiCreditGrants.userId, id));
      const [reservation] = await db.select().from(aiUsageReservations).where(eq(aiUsageReservations.taskId, taskId));
      expect(task).toMatchObject({ status: "draft", rawInput: goal, totalDays: 0 });
      expect(grant.remaining).toBe(3);
      expect(reservation.status).toBe("released");
      expect(await db.select().from(subtasks).where(eq(subtasks.taskId, taskId))).toEqual([]);

      const planned = Array.from({ length: 18 }, (_, index) => ({
        title: `练习 ${index + 1}`, description: "提交练习结果与复盘",
        duration_days: 5, start_day: index * 5, bloom_level: index < 9 ? 2 : 3,
        deep_work_hours: index % 2 ? 0.9 : 0.8, resource_indices: [],
      }));
      const replies = [
        { task_name: "完成命令行项目", estimated_total_hours: 77, search_intents: [] },
        { search_intents: [] },
        { subtasks: planned },
        { pass: true },
      ];
      chat.mockImplementation(async function* () {
        yield { choices: [{ delta: { content: JSON.stringify(replies.shift()) } }] };
      });
      const continued = await POST(new NextRequest(`https://local.test/api/tasks/${taskId}/analyze`, {
        method: "POST", headers: { cookie: `__Host-session=${cookie}`, "content-type": "application/json" },
        body: JSON.stringify({ answers: {
          "想做出什么作品？": "完成命令行工具，做一个 90 天计划",
          "每周可投入几小时？": "每周 6 小时",
        } }),
      }), { params: Promise.resolve({ id: taskId }) });
      const result = await continued.json();
      expect(continued.status).toBe(200);
      expect(result).toMatchObject({ kind: "plan", result: { totalDays: 90, rawInput: goal,
        planningBrief: { weeklyHours: 6, milestones: expect.arrayContaining([expect.objectContaining({
          successCriteria: "提交练习结果与复盘",
        })]) },
      } });
      expect(result.result.subtasks).toHaveLength(18);
      expect(messages[0]).toContain("每个阶段提供可运行的示例");
      expect(messages[3]).toContain("每个阶段提供可运行的示例");
      expect(messages[4]).toContain("每个阶段提供可运行的示例");
      const [updatedGrant] = await db.select().from(aiCreditGrants).where(eq(aiCreditGrants.userId, id));
      expect(updatedGrant.remaining).toBe(2);
    } finally {
      appAi.chat = previous;
      if (commerce === undefined) delete process.env.GRADUS_COMMERCE_ENABLED;
      else process.env.GRADUS_COMMERCE_ENABLED = commerce;
      if (provider === undefined) delete process.env.GRADUS_PAYMENT_PROVIDER;
      else process.env.GRADUS_PAYMENT_PROVIDER = provider;
      await db.delete(users).where(eq(users.id, id));
    }
  },
);
