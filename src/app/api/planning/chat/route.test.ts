import { expect, spyOn, test } from "bun:test";
import { eq } from "drizzle-orm";
import { NextRequest } from "next/server";
import { appAi } from "@/lib/ai-client";
import { signSession } from "@/lib/auth/jwt";
import { db } from "@/lib/db/client";
import { users } from "@/lib/db/schema";
import { POST } from "./route";

test("对话接口拒绝未登录请求", async () => {
  const response = await POST(new NextRequest("https://local.test/api/planning/chat", {
    method: "POST",
    body: JSON.stringify({ messages: [{ role: "user", content: "想学 Python" }] }),
  }));
  expect(response.status).toBe(401);
});

test.skipIf(process.env.GRADUS_PLANNING_INTEGRATION !== "1")(
  "AI 空回复返回明确错误，不让对话停在空白气泡",
  async () => {
    const userId = crypto.randomUUID();
    const email = userId + "@local.test";
    await db.insert(users).values({ id: userId, email, emailLower: email, passwordHash: "fixture" });
    const cookie = "__Host-session=" + await signSession({ sub: userId, email, name: "测试用户" });
    const chat = spyOn(appAi, "chat").mockResolvedValue({
      choices: [{ message: { content: "   " } }],
      usage: { promptTokens: 0, cachedTokens: 0, completionTokens: 0 },
      meta: { provider: "byok", model: "fixture" },
    } as never);
    try {
      const response = await POST(new NextRequest("https://local.test/api/planning/chat", {
        method: "POST",
        headers: { cookie, "Content-Type": "application/json" },
        body: JSON.stringify({ messages: [{ role: "user", content: "想学 Python" }] }),
      }));
      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({ ok: false, error: expect.stringContaining("没给出回复") });
    } finally {
      chat.mockRestore();
      await db.delete(users).where(eq(users.id, userId));
    }
  },
);
