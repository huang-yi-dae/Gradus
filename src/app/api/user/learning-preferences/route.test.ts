import { expect, test } from "bun:test";
import { eq, inArray } from "drizzle-orm";
import { signSession } from "@/lib/auth/jwt";
import { db } from "@/lib/db/client";
import { replaceSubtasks } from "@/lib/db/queries/tasks";
import { personalLearningHints } from "@/lib/db/queries/learning-preferences";
import { subtasks, tasks, users } from "@/lib/db/schema";
import { GET, PATCH } from "./route";

const endpoint = "https://local.test/api/user/learning-preferences";
test("未登录不可读取或设置学习偏好", async () => {
  expect((await GET(new Request(endpoint))).status).toBe(401);
  expect((await PATCH(new Request(endpoint, { method: "PATCH" }))).status).toBe(401);
});

test.skipIf(process.env.GRADUS_PLANNING_INTEGRATION !== "1")(
  "按本人记录预览，不自动开启，重排后仍计入有效评价，删除计划清除历史建议", async () => {
    const [owner, other, id] = Array.from({ length: 3 }, () => crypto.randomUUID());
    const plan = { userId: owner, title: "私有计划", startDate: new Date(Date.now() - 864000000), rawInput: "" };
    const steps = Array.from({ length: 5 }, (_, sortOrder) => ({
      title: "私有视频", sortOrder, startDay: sortOrder, durationDays: 1, learningMethod: "video" as const,
    }));
    const req = async (sub: string, body?: object) => {
      const session = await signSession({ sub, name: "测试", email: sub + "@local.test" });
      return new Request(endpoint, { method: body ? "PATCH" : "GET", body: JSON.stringify(body),
        headers: { cookie: "__Host-session=" + session, "Content-Type": "application/json" } });
    };
    const preview = async (sub = owner) => (await GET(await req(sub))).json();
    try {
      await db.insert(users).values([owner, other].map((userId) => ({ id: userId, email: userId + "@local.test" })));
      await db.insert(tasks).values({ id, userId: owner, title: plan.title });
      await replaceSubtasks(id, steps, plan);
      await db.update(subtasks).set({ completed: true, completedAt: new Date(), timeFeedback: "slower", experience: "liked" })
        .where(eq(subtasks.taskId, id));
      const response = await GET(await req(owner));
      expect(response.headers.get("cache-control")).toContain("no-store");
      const data = await response.json();
      expect(JSON.stringify(data)).not.toContain("私有");
      expect(data.enabled).toBeFalse();
      expect(data.summary.methods[0]).toMatchObject({ due: 5, finishedDue: 5, liked: 5 });
      expect(data.hints.join("")).toContain("喜欢看视频");
      expect(data.hints.join("")).toContain("留出缓冲");
      expect((await PATCH(await req(owner, { enabled: "false" }))).status).toBe(400);
      expect((await PATCH(await req(owner, { enabled: true, userId: other }))).status).toBe(200);
      expect(await preview(other)).toMatchObject({ enabled: false, hints: [] });
      expect((await preview()).enabled).toBeTrue();
      await replaceSubtasks(id, steps, plan);
      await db.update(tasks).set({ archivedAt: new Date() }).where(eq(tasks.id, id));
      expect(await personalLearningHints(owner)).toEqual(data.hints);
      expect((await preview()).summary.methods[0].liked).toBe(5);
      expect((await PATCH(await req(owner, { enabled: false }))).status).toBe(200);
      expect((await preview()).enabled).toBeFalse();
      await db.delete(tasks).where(eq(tasks.id, id));
      expect(await personalLearningHints(owner)).toEqual([]);
    } finally {
      await db.delete(users).where(inArray(users.id, [owner, other]));
    }
  },
);
