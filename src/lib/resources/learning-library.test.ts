import { expect, test } from "bun:test";
import { eq, inArray } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { learningResources, learningRoutes, subtasks, tasks, users } from "@/lib/db/schema";
import type { ValidatedResource } from "@/lib/resource-validator";
import { collectSearchResources, listLearningResources, refreshLibraryResource } from "./learning-library";
import { saveRouteSnapshot } from "./route-snapshot";

test.skipIf(process.env.GRADUS_PLANNING_INTEGRATION !== "1")(
  "跨轮去重、复检与搜索按账号隔离，路线随任务删除，资源随账号删除",
  async () => {
    const [a, b, taskId] = [crypto.randomUUID(), crypto.randomUUID(), crypto.randomUUID()];
    const url = "https://example.org/video?id=4";
    const item: ValidatedResource = { url, title: "Python 入门", type: "link", trust_level: "verified",
      verification_version: 1, http_status: 200, url_status: "ok" };
    const dead: ValidatedResource = { ...item, http_status: 404, url_status: "not_found" };
    try {
      await db.insert(users).values([{ id: a }, { id: b }]);
      await collectSearchResources(a, [item, item, { ...dead, url: "https://example.org/missing" }]);
      await collectSearchResources(a, [item]);
      await collectSearchResources(b, [item]);
      await refreshLibraryResource(a, url, dead, new Date());
      expect((await listLearningResources(a, "python", 0)).items).toMatchObject([{ url, hits: 2, usable: false }]);
      expect((await listLearningResources(b, "", 0)).items).toMatchObject([{ url, hits: 1, usable: true }]);
      expect((await listLearningResources(a, "%", 0)).items).toEqual([]);
      await collectSearchResources(a, [item]);
      expect((await listLearningResources(a, "", 0)).items).toMatchObject([{ url, hits: 3, usable: true }]);
      await collectSearchResources(a, [dead]);
      expect((await listLearningResources(a, "", 0)).items).toMatchObject([{ url, hits: 3, usable: false }]);

      await db.insert(tasks).values({ id: taskId, userId: a, title: "计划" });
      const steps = await db.insert(subtasks).values([1, 0].map((sortOrder) => ({
        title: "步骤" + sortOrder, taskId, sortOrder, description: "私有详情",
      }))).returning();
      const snapshots = () => db.select().from(learningRoutes).where(eq(learningRoutes.taskId, taskId));
      await saveRouteSnapshot(b, taskId, steps);
      expect(await snapshots()).toHaveLength(0);
      await saveRouteSnapshot(a, taskId, steps);
      await saveRouteSnapshot(a, taskId, [...steps].reverse());
      const history = await snapshots();
      expect(history).toHaveLength(1);
      expect(history[0].steps.map((s) => s.title)).toEqual(["步骤0", "步骤1"]);
      expect(history[0].steps[0]).not.toHaveProperty("description");
      await db.delete(subtasks).where(eq(subtasks.taskId, taskId));
      const revised = await db.insert(subtasks).values({ taskId, title: "重新规划" }).returning();
      await saveRouteSnapshot(a, taskId, revised);
      expect(await snapshots()).toHaveLength(2);
      await db.delete(tasks).where(eq(tasks.id, taskId));
      expect(await snapshots()).toHaveLength(0);
      expect((await listLearningResources(a, "", 0)).items).toHaveLength(1);
    } finally {
      await db.delete(users).where(inArray(users.id, [a, b]));
    }
    expect(await db.select().from(learningResources).where(inArray(learningResources.userId, [a, b]))).toHaveLength(0);
  },
);
