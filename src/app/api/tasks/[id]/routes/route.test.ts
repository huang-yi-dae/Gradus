import { expect, test } from "bun:test";
import { eq, inArray, sql } from "drizzle-orm";
import { NextRequest } from "next/server";
import { signSession } from "@/lib/auth/jwt";
import { deliverWatchaUsage } from "@/lib/commerce/watcha-usage";
import { db } from "@/lib/db/client";
import { replaceSubtasks } from "@/lib/db/queries/tasks";
import { learningRoutes, subtasks, tasks, users, watchaUsageAttempts } from "@/lib/db/schema";
import { replaceRouteSteps } from "@/lib/resources/route-snapshot";
import { routeExecution } from "@/lib/resources/route-execution";
import { PATCH } from "../subtasks/[subtaskId]/route";
import { GET } from "./route";

const root = "https://local.test/api/tasks/";
const context = (id: string) => ({ params: Promise.resolve({ id }) });
const fixture = [{ title: "基础", sortOrder: 0, startDay: 0, durationDays: 2, deepWorkHours: 3, learningMethod: "video" as const },
  { title: "应用", sortOrder: 1, startDay: 2, durationDays: 1, description: "私有描述" }];

async function headers(sub: string) {
  const token = await signSession({ sub, name: "测试", email: sub + "@local.test" });
  return { cookie: "__Host-session=" + token };
}

test("路线记录需要认证", async () => {
  expect((await GET(new NextRequest(root), context(crypto.randomUUID()))).status).toBe(401);
});

test("无法匹配的历史快照保留未知状态，不套用同名新步骤的完成率", () => {
  const route = { taskId: crypto.randomUUID(), firstStepId: crypto.randomUUID(), createdAt: new Date(),
    steps: [{ ...fixture[0], topic: null, deepWorkHours: 3, bloomLevel: null }], finalProgress: null,
    replacedBy: null, replacedAt: null, adjustments: [] };
  const step = { id: crypto.randomUUID(), sortOrder: 0, startDay: 0, completed: true,
    completedAt: new Date().toISOString(), timeFeedback: null };
  expect(routeExecution(route, [step])).toMatchObject({ state: "unknown", summary: null, steps: [{ execution: null }] });
  expect(routeExecution(route, [{ ...step, id: route.firstStepId }]).summary?.completionRate).toBe(1);
});

test.skipIf(process.env.GRADUS_PLANNING_INTEGRATION !== "1")(
  "快照存储失败只回滚采集保存点，计划依然交付", async () => {
    const userId = crypto.randomUUID(), taskId = crypto.randomUUID();
    try {
      await db.insert(users).values({ id: userId, email: userId + "@local.test" });
      await db.insert(tasks).values({ id: taskId, userId, title: "练习" });
      await db.transaction(async (tx) => {
        // 只在本事务用拒绝插入的临时表遮蔽快照表，不改持久表结构。
        await tx.execute(sql`create temporary table learning_route_snapshots
          (like public.learning_route_snapshots including all, check (false)) on commit drop`);
        const rows = fixture.map((s) => ({ ...s, taskId }));
        expect(await replaceRouteSteps(tx, userId, taskId, rows)).toHaveLength(2);
      });
      expect(await db.select().from(subtasks).where(eq(subtasks.taskId, taskId))).toHaveLength(2);
      expect(await db.select().from(learningRoutes).where(eq(learningRoutes.taskId, taskId))).toHaveLength(0);
    } finally {
      await db.delete(users).where(eq(users.id, userId));
    }
  },
);

test.skipIf(process.env.GRADUS_PLANNING_INTEGRATION !== "1")(
  "按版本保存完成率、调整和反馈，归档保留，越权及事务回滚不能改变路线", async () => {
    const [owner, other, id] = Array.from({ length: 3 }, () => crypto.randomUUID());
    const plan = { userId: owner, title: "示例", startDate: new Date(), rawInput: "私有输入" };
    const history = async (user = owner) => GET(new NextRequest(root + id + "/routes",
      { headers: await headers(user) }), context(id));
    const read = async () => (await history()).json();
    try {
      await db.insert(users).values([owner, other].map((userId) => ({ id: userId, email: userId + "@local.test" })));
      await db.insert(tasks).values({ id, userId: owner, title: plan.title });
      expect((await history(other)).status).toBe(404);
      expect((await history()).headers.get("cache-control")).toContain("no-store");
      expect((await read()).versions).toHaveLength(0);
      const [first, second] = await replaceSubtasks(id, fixture, plan);
      const patch = async (body: object, subtaskId = first.id) => PATCH(new NextRequest(root + id + "/subtasks/" + subtaskId,
        { method: "PATCH", headers: await headers(owner), body: JSON.stringify(body) }),
        { params: Promise.resolve({ id, subtaskId }) });
      await patch({ action: "unpostpone" });
      await patch({ action: "postpone" });
      await patch({ action: "unpostpone" });
      await patch({ action: "postpone" }, second.id);
      const { completedAt } = await (await patch({ completed: true })).json();
      expect((await patch({ action: "timeFeedback", completedAt, feedback: "slower" })).status).toBe(200);
      await patch({ completed: true }, second.id);
      const current = (await read()).versions[0];
      expect(current).toMatchObject({ state: "current", versionId: first.id, summary: {
        total: 2, completed: 2, completionRate: 1, feedback: { unanswered: 1, slower: 1, as_expected: 0, faster: 0 },
      } });
      expect(current.adjustments).toMatchObject([{ fromDay: 0, toDay: 1 }, { fromDay: 1, toDay: 0 },
        { stepId: second.id, fromDay: 2, toDay: 3 }]);
      expect(current.steps[1]).toMatchObject({ plan: { startDay: 2 }, execution: { startDay: 3 } });
      expect(JSON.stringify(current)).not.toContain("私有");
      await patch({ completed: false });
      expect((await read()).versions[0].summary).toMatchObject({ completed: 1, feedback: { slower: 0, unanswered: 1 } });
      const done = await (await patch({ completed: true })).json();
      await patch({ action: "timeFeedback", completedAt: done.completedAt, feedback: "faster" });
      await patch({ action: "experience", completedAt: done.completedAt, feedback: "neutral" });
      await patch({ completed: false }, second.id);
      const rows = fixture.map((s) => ({ ...s, taskId: id }));
      await expect(db.transaction((tx) => replaceRouteSteps(tx, other, id, rows))).rejects.toThrow("计划不可修改");
      await expect(db.transaction(async (tx) => {
        await replaceRouteSteps(tx, owner, id, rows);
        throw new Error("取消交付");
      })).rejects.toThrow("取消交付");
      expect((await read()).versions).toHaveLength(1);
      const [next] = await replaceSubtasks(id, fixture, plan);
      await db.update(tasks).set({ archivedAt: new Date() }).where(eq(tasks.id, id));
      const result = await read();
      expect(result.archived).toBeTrue();
      expect(result.versions).toHaveLength(2);
      expect(result.versions[0]).toMatchObject({ state: "current", versionId: next.id, adjustments: [],
        summary: { completed: 0, completionRate: 0, feedback: { faster: 0 } } });
      expect(result.versions[1]).toMatchObject({ state: "replaced", versionId: first.id, replacedBy: next.id,
        summary: { completed: 1, completionRate: 0.5, feedback: { faster: 1, unanswered: 0 } } });
      expect(result.versions[1].steps[0].execution.completedAt).toBe(done.completedAt);
      expect(result.versions[1].steps[0]).toMatchObject({ plan: { learningMethod: "video" }, execution: { experience: "neutral" } });
      expect(result.versions[0].steps[0].execution.experience).toBeNull();
      expect(result.versions[1].adjustments).toEqual(current.adjustments);
      await db.delete(tasks).where(eq(tasks.id, id));
      expect((await history()).status).toBe(404);
      expect(await db.select().from(learningRoutes).where(eq(learningRoutes.taskId, id))).toHaveLength(0);
    } finally {
      await db.delete(users).where(inArray(users.id, [owner, other]));
    }
  },
);

test.skipIf(process.env.GRADUS_PLANNING_INTEGRATION !== "1")(
  "观猹已消费记录交付及重试共享同一版本，不调用平台扣费", async () => {
    const userId = crypto.randomUUID(), taskId = crypto.randomUUID();
    const config = { apiKey: "", baseUrl: "https://local.test", entitlementIds: { pack10: "", pack30: "" } };
    try {
      await db.insert(users).values({ id: userId, email: userId + "@local.test" });
      await db.insert(tasks).values({ id: taskId, userId, title: "练习" });
      await replaceSubtasks(taskId, fixture, { userId, title: "练习", rawInput: "", startDate: new Date() });
      const [attempt] = await db.insert(watchaUsageAttempts).values({ userId, taskId, entitlementId: "fixture",
        status: "consumed", payload: { taskName: "重排", startDate: new Date().toISOString(), subtaskItems: fixture } }).returning();
      const initial = await deliverWatchaUsage(config, attempt);
      const retry = await deliverWatchaUsage(config, attempt);
      expect(retry.saved[0].id).toBe(initial.saved[0].id);
      const rows = await db.select().from(learningRoutes).where(eq(learningRoutes.taskId, taskId));
      expect(rows).toHaveLength(2);
      expect(rows.filter((row) => row.replacedBy === initial.saved[0].id)).toHaveLength(1);
    } finally {
      await db.delete(watchaUsageAttempts).where(eq(watchaUsageAttempts.taskId, taskId));
      await db.delete(users).where(eq(users.id, userId));
    }
  },
);
