import { expect, test } from "bun:test";
import { inArray } from "drizzle-orm";
import { signSession } from "@/lib/auth/jwt";
import { db } from "@/lib/db/client";
import { subtasks, tasks, users } from "@/lib/db/schema";
import { GET } from "./route";

const url = "https://local.test/api/calendar/ics";
test("未登录不能导出日历", async () => {
  expect((await GET(new Request(url))).status).toBe(401);
});

test.skipIf(process.env.GRADUS_PLANNING_INTEGRATION !== "1")("ICS 只包含当前账号的任务", async () => {
  const accountIds = [crypto.randomUUID(), crypto.randomUUID()];
  const taskIds = [crypto.randomUUID(), crypto.randomUUID()];
  try {
    await db.insert(users).values(accountIds.map((id) => ({ id })));
    await db.insert(tasks).values(taskIds.map((id, index) => ({
      id, userId: accountIds[index], title: "fixture", startDate: new Date("2027-01-01T16:00:00Z"),
    })));
    await db.insert(subtasks).values(taskIds.map((taskId, index) => ({
      taskId, title: `账户 ${index} 的私有练习`, startDay: 2, durationDays: 1,
    })));
    const session = await signSession({ sub: accountIds[0], email: "calendar@local.test", name: "fixture" });
    const response = await GET(new Request(url, { headers: { cookie: `__Host-session=${session}` } }));
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(response.headers.get("content-disposition")).toBe('attachment; filename="gradus.ics"');
    const text = await response.text();
    expect(text).toContain("账户 0 的私有练习");
    expect(text).toContain("DTSTART;VALUE=DATE:20270104");
    expect(text).not.toContain("账户 1 的私有练习");
  } finally {
    await db.delete(users).where(inArray(users.id, accountIds));
  }
});
