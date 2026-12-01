import { expect, test } from "bun:test";
import { eq, inArray } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { notifications, resourceChecks, subtasks, tasks, users } from "@/lib/db/schema";
import {
  nextResourceCheckAt, recheckDueResources, shouldAlertResourceTransition, syncTaskResourceChecks,
} from "./resource-recheck";
import { classifyResourceCheck } from "./resource-check-state";

test("可学七天后复检，状态未知和失效的资源次日复检", () => {
  const now = new Date("2026-12-02T00:00:00Z");
  expect(nextResourceCheckAt("available", now).getTime() - now.getTime()).toBe(7 * 86_400_000);
  expect(nextResourceCheckAt("ended", now).getTime() - now.getTime()).toBe(86_400_000);
  expect(nextResourceCheckAt("unknown", now).getTime() - now.getTime()).toBe(86_400_000);
});

test("状态迁移只提醒首次确认，限流和服务端错误仍是未知", () => {
  expect(shouldAlertResourceTransition("unknown", "ended")).toBe(true);
  expect(shouldAlertResourceTransition("ended", "closed")).toBe(false);
  expect(shouldAlertResourceTransition("available", "ended")).toBe(true);
  for (const code of [429, 503]) {
    expect(classifyResourceCheck({ title: "fixture", type: "course", trust_level: "verified",
      http_status: code, url_status: "dead", content_status: "ended" })).toMatchObject({ status: "unknown", missing: false });
  }
});

test.skipIf(process.env.GRADUS_PLANNING_INTEGRATION !== "1")(
  "复检只修改到期记录所属账号，同一状态和并发运行均不重复通知",
  async () => {
    const accountIds = [crypto.randomUUID(), crypto.randomUUID()];
    const taskIds = [crypto.randomUUID(), crypto.randomUUID()];
    const url = "https://example.com/resource";
    const item = { title: "fixture", type: "course", trust_level: "verified", url,
      url_status: "ok", content_status: "available" };
    const rows = [{ resources: JSON.stringify([item, { ...item, url: "file:///private" }]) }];
    try {
      await db.insert(users).values(accountIds.map((id) => ({ id })));
      await db.insert(tasks).values(taskIds.map((id, index) => ({ id, userId: accountIds[index], title: "fixture" })));
      await db.insert(subtasks).values(taskIds.map((taskId) => ({ taskId, title: "fixture", resources: rows[0].resources })));
      for (const [index, id] of accountIds.entries()) await syncTaskResourceChecks(id, taskIds[index], rows);
      expect(await db.select().from(resourceChecks).where(inArray(resourceChecks.userId, accountIds))).toHaveLength(2);
      const markDue = () => db.update(resourceChecks).set({ nextCheckAt: new Date(0) })
        .where(eq(resourceChecks.userId, accountIds[0]));
      await markDue();
      const validate: typeof import("@/lib/resource-validator").validateResources = async (items) =>
        items.map((resource) => ({ ...resource, url_status: "ok", content_status: "ended" }));
      const results = await Promise.all([recheckDueResources(1, validate), recheckDueResources(1, validate)]);
      expect(results.reduce((sum, result) => sum + result.checked, 0)).toBe(1);
      const [a] = await db.select().from(subtasks).where(eq(subtasks.taskId, taskIds[0]));
      const [b] = await db.select().from(subtasks).where(eq(subtasks.taskId, taskIds[1]));
      expect(JSON.parse(a.resources ?? "[]")[0]).toMatchObject({ content_status: "ended",
        last_checked_at: expect.any(String) });
      expect(JSON.parse(b.resources ?? "[]")[0]).toMatchObject({ content_status: "available" });
      await markDue();
      await recheckDueResources(1, validate);
      const alerts = await db.select().from(notifications).where(inArray(notifications.userId, accountIds));
      expect(alerts).toHaveLength(1);
      expect(alerts[0]).toMatchObject({ userId: accountIds[0], link: `/task/${taskIds[0]}` });
    } finally {
      await db.delete(notifications).where(inArray(notifications.userId, accountIds));
      await db.delete(users).where(inArray(users.id, accountIds));
    }
  },
);
