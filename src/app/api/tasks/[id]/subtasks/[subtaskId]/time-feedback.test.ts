import { expect, test } from "bun:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { buildMcpServer } from "@/lib/mcp/server";
import { eq, inArray } from "drizzle-orm";
import { NextRequest } from "next/server";
import { signSession } from "@/lib/auth/jwt";
import { db } from "@/lib/db/client";
import { subtasks, tasks, users } from "@/lib/db/schema";
import { PATCH } from "./route";

test.skipIf(process.env.GRADUS_PLANNING_INTEGRATION !== "1")(
  "反馈按本次打卡隔离，不能越权、修改归档或让旧反馈覆盖下次打卡",
  async () => {
    const [owner, other, id, subtaskId] = Array.from({ length: 4 }, () => crypto.randomUUID());
    const patch = async (body: object, sub = owner) => {
      const session = await signSession({ sub, name: "测试", email: sub + "@local.test" });
      return PATCH(new NextRequest(`https://local.test/api/tasks/${id}/subtasks/${subtaskId}`, {
        method: "PATCH", body: JSON.stringify(body), headers: { cookie: "__Host-session=" + session },
      }), { params: Promise.resolve({ id, subtaskId }) });
    };
    const read = async () => (await db.select().from(subtasks).where(eq(subtasks.id, subtaskId)))[0];
    try {
      await db.insert(users).values([owner, other].map((userId) => ({ id: userId, email: userId + "@local.test" })));
      await db.insert(tasks).values({ id, userId: owner, title: "学数组" });
      await db.insert(subtasks).values({ id: subtaskId, taskId: id, title: "做练习", durationDays: 2, deepWorkHours: 1.5 });
      const first = await (await patch({ completed: true })).json();
      const submit = { action: "timeFeedback", completedAt: first.completedAt, feedback: "faster" };
      expect(first).toMatchObject({ completedAt: expect.any(String), timeFeedback: null });
      expect((await patch(submit, other)).status).toBe(404);
      for (const change of [{ feedback: "other" }, { feedback: "constructor" }, { completedAt: "invalid" }]) {
        expect((await patch({ ...submit, ...change })).status).toBe(400);
      }
      expect(await read()).toMatchObject({ completed: true, timeFeedback: null });
      const experience = { ...submit, action: "experience", feedback: "liked" };
      expect((await patch(experience, other)).status).toBe(404);
      expect((await patch({ ...experience, feedback: "faster" })).status).toBe(400);
      expect((await patch(experience)).status).toBe(200);
      expect(await read()).toMatchObject({ experience: "liked", timeFeedback: null });
      for (const feedback of ["faster", "as_expected", "slower"]) {
        expect((await patch({ ...submit, feedback })).status).toBe(200);
        expect(await read()).toMatchObject({ completed: true, timeFeedback: feedback, completedAt: new Date(first.completedAt) });
      }
      await patch({ completed: true });
      expect((await read()).timeFeedback).toBe("slower");
      expect((await read()).experience).toBe("liked");
      await db.update(tasks).set({ archivedAt: new Date() }).where(eq(tasks.id, id));
      expect((await patch(submit)).status).toBe(409);
      await db.update(tasks).set({ archivedAt: null }).where(eq(tasks.id, id));
      await patch({ completed: false });
      expect(await read()).toMatchObject({ completed: false, completedAt: null, timeFeedback: null });
      expect((await patch(submit)).status).toBe(409);
      await patch({ completed: true });
      expect((await patch(submit)).status).toBe(409);
      expect(await read()).toMatchObject({ completed: true, timeFeedback: null });
      const latest = (await read()).completedAt!.toISOString();
      expect((await patch(experience)).status).toBe(409);
      expect((await read()).experience).toBeNull();
      expect((await patch({ ...experience, completedAt: latest })).status).toBe(200);
      expect((await patch({ ...submit, completedAt: latest })).status).toBe(200);
      const server = buildMcpServer(owner);
      const client = new Client({ name: "feedback-test", version: "1.0" });
      const [a, b] = InMemoryTransport.createLinkedPair();
      try {
        await server.connect(a);
        await client.connect(b);
        const result = await client.callTool({ name: "complete_subtask", arguments: { subtask_id: subtaskId, completed: false } });
        expect(result.isError).not.toBe(true);
        expect((await read()).experience).toBeNull();
        expect(await read()).toMatchObject({ completed: false, completedAt: null, timeFeedback: null });
      } finally {
        await client.close();
        await server.close();
      }
    } finally {
      await db.delete(users).where(inArray(users.id, [owner, other]));
    }
  },
);
