import { expect, test } from "bun:test";
import { inArray } from "drizzle-orm";
import { signSession } from "@/lib/auth/jwt";
import { db } from "@/lib/db/client";
import { users } from "@/lib/db/schema";
import { GET, PATCH } from "./route";

const endpoint = "https://local.test/api/user/instruction";

test("缺少会话时读取和保存都返回 401", async () => {
  expect((await GET(new Request(endpoint))).status).toBe(401);
  expect((await PATCH(new Request(endpoint, { method: "PATCH" }))).status).toBe(401);
});

test.skipIf(process.env.GRADUS_PLANNING_INTEGRATION !== "1")(
  "账号只能修改自己的手写 instruction，错误输入不覆盖已保存内容",
  async () => {
    const accounts = Array.from({ length: 2 }, () => {
      const id = crypto.randomUUID();
      return { id, email: `${id}@local.test`, emailLower: `${id}@local.test`, name: "fixture" };
    });
    try {
      await db.insert(users).values(accounts);
      const [a, b] = await Promise.all(accounts.map(async (account) => {
        const session = await signSession({ sub: account.id, email: account.email, name: account.name });
        return { cookie: `__Host-session=${session}`, "content-type": "application/json" };
      }));
      const patch = (body: string) => PATCH(new Request(endpoint, { method: "PATCH", headers: a, body }));
      const saved = await patch(JSON.stringify({ userId: accounts[1].id, instruction: "优先视频与练习" }));
      expect(saved.status).toBe(200);
      expect(saved.headers.get("cache-control")).toBe("private, no-store");
      expect((await patch(JSON.stringify({ instruction: "x".repeat(20001) }))).status).toBe(400);
      expect((await patch("{broken")).status).toBe(400);
      expect(await (await GET(new Request(endpoint, { headers: a }))).json()).toMatchObject({ instruction: "优先视频与练习" });
      expect(await (await GET(new Request(endpoint, { headers: b }))).json()).toMatchObject({ instruction: "" });
      expect(await (await patch(JSON.stringify({ instruction: "" }))).json()).toMatchObject({ instruction: "" });
    } finally {
      await db.delete(users).where(inArray(users.id, accounts.map((account) => account.id)));
    }
  },
);
