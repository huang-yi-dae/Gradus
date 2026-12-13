import { expect, test } from "bun:test";
import { eq, inArray } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { notifications, resourceChecks, subtasks, tasks, users } from "@/lib/db/schema";
import {
  nextResourceCheckAt, recheckDueResources, shouldAlertResourceTransition, syncTaskResourceChecks,
} from "./resource-recheck";
import { classifyResourceCheck } from "./resource-check-state";
import { recheckLibraryEntry } from "./resource-recheck";
import { collectSearchResources, listLearningResources } from "./learning-library";
import { validateResources } from "@/lib/resource-validator";
import { resourceAvailability } from "./resource-availability";

test("可学七天后复检，状态未知和失效的资源次日复检", () => {
  const now = new Date("2026-12-02T00:00:00Z");
  expect(nextResourceCheckAt("available", now).getTime() - now.getTime()).toBe(7 * 86_400_000);
  expect(nextResourceCheckAt("ended", now).getTime() - now.getTime()).toBe(86_400_000);
  expect(nextResourceCheckAt("unknown", now).getTime() - now.getTime()).toBe(86_400_000);
});

test.skipIf(process.env.GRADUS_PLANNING_INTEGRATION !== "1")(
  "手动复检从开放到过期，后续空白页不洗掉警告，再次开放才恢复", async () => {
    const userId = crypto.randomUUID(), taskId = crypto.randomUUID();
    const url = "https://www.icourse163.org/course/NEU-123?tid=2018";
    const page = (html: string): typeof validateResources => (items) =>
      validateResources(items, async () => new Response(html));
    const getItem = async () => {
      const [step] = await db.select().from(subtasks).where(eq(subtasks.taskId, taskId));
      return resourceAvailability(JSON.parse(step.resources!)[0]);
    };
    try {
      await db.insert(users).values({ id: userId });
      await db.insert(tasks).values({ id: taskId, userId, title: "课堂展示" });
      const items = await page("正在开课")([{ title: "英语语言学概论", type: "course", url, trust_level: "verified" }]);
      const rows = [{ resources: JSON.stringify(items) }];
      await db.insert(subtasks).values({ taskId, title: "看课程", ...rows[0] });
      await collectSearchResources(userId, items);
      await syncTaskResourceChecks(userId, taskId, rows);
      expect((await getItem()).open).toBe(true);
      for (const body of ["开课时间：2018-01-02 至 2018-06-03 报名中", "<div></div>"]) {
        const check = await recheckLibraryEntry(userId, url, page(body));
        expect(check).toMatchObject({ usable: false, checkStatus: "ended" });
        expect(await getItem()).toMatchObject({ ended: true, usable: false });
      }
      await recheckLibraryEntry(userId, url, page("正在开课"));
      expect((await getItem()).open).toBe(true);
      expect((await listLearningResources(userId, "", 0)).items).toMatchObject([{ usable: true, hits: 1, checkStatus: "open" }]);
    } finally {
      await db.delete(notifications).where(eq(notifications.userId, userId));
      await db.delete(users).where(eq(users.id, userId));
    }
  },
);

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
