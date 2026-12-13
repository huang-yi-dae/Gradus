import { expect, spyOn, test } from "bun:test";
import * as guard from "@/lib/ssrf-guard";
import { courses } from "@/lib/resources/course-catalog";
import { inArray } from "drizzle-orm";
import { NextRequest } from "next/server";
import { signSession } from "@/lib/auth/jwt";
import { migrateGuestData, settleGuestAfterAuth } from "@/lib/auth/guest-migration";
import { db } from "@/lib/db/client";
import { users } from "@/lib/db/schema";
import { collectSearchResources } from "@/lib/resources/learning-library";
import { GET, PATCH, POST } from "./route";

const endpoint = "https://local.test/api/resources/library";

test("资源库拒绝未携带会话的请求", async () => {
  expect((await GET(new NextRequest(endpoint))).status).toBe(401);
});

test.skipIf(process.env.GRADUS_PLANNING_INTEGRATION !== "1")(
  "真实会话只能查本人资源，纯资源游客确认迁移后同链接合并，分页无重复",
  async () => {
    const guest = crypto.randomUUID(), member = crypto.randomUUID();
    const email = member + "@local.test";
    const material = (i: number) => ({ title: "教材 " + i, type: "link" as const, trust_level: "verified" as const,
      url: "https://example.org/doc/" + i, url_status: "ok" as const, verification_version: 1, http_status: 200 });
    try {
      await db.insert(users).values([{ id: guest, email: "temp-" + guest + "@anon.local", passwordHash: "" },
        { id: member, email, emailLower: email, passwordHash: "fixture" }]);
      const cookie = "__Host-session=" + await signSession({ sub: member, email, name: "用户" });
      const get = (params = "") => GET(new NextRequest(endpoint + params, { headers: { cookie } }));
      const rate = (n: number, rating: unknown) => PATCH(new NextRequest(endpoint, {
        method: "PATCH", headers: { cookie }, body: JSON.stringify({ url: material(n).url, rating, userId: guest }),
      }));
      await collectSearchResources(guest, Array.from({ length: 31 }, (_, i) => material(i)));
      await collectSearchResources(member, [material(0)]);
      expect((await rate(0, "arbitrary")).status).toBe(400);
      expect((await rate(1, "outdated")).status).toBe(404);
      expect((await POST(new NextRequest(endpoint, { method: "POST", headers: { cookie },
        body: JSON.stringify({ url: material(1).url }) }))).status).toBe(404);
      expect((await rate(0, "ended")).status).toBe(200);
      expect((await get("?offset=-1")).status).toBe(400);
      const before = await get("?userId=" + guest);
      expect(before.headers.get("Cache-Control")).toContain("no-store");
      expect(await before.json()).toMatchObject({ hasMore: false, items: [{ hits: 1 }] });
      expect(await settleGuestAfterAuth(guest, member)).toBe(true);
      expect(await migrateGuestData(guest, member)).toMatchObject({ tasks: 0, resources: 31 });
      const first = await (await get()).json();
      const second = await (await get("?offset=30")).json();
      expect(first.items).toHaveLength(30);
      expect(first.hasMore).toBe(true);
      expect(second.hasMore).toBe(false);
      expect(new Set([...first.items, ...second.items].map((item) => item.url)).size).toBe(31);
      expect(await (await get("?q=doc%2F0")).json()).toMatchObject({ items: [{ hits: 2, rating: "ended" }] });
      expect((await collectSearchResources(member, [material(0)])).excluded).toEqual(new Set([material(0).url]));
      expect((await rate(0, "outdated")).status).toBe(200);
      expect((await collectSearchResources(member, [material(0)])).excluded).toEqual(new Set([material(0).url]));
      for (const value of ["too_hard", "helpful", null]) {
        expect(await (await rate(0, value)).json()).toEqual({ rating: value });
        const saved = await collectSearchResources(member, [material(0)]);
        expect(saved.excluded.size).toBe(0);
        expect(saved.ratings.get(material(0).url) ?? null).toBe(value);
      }
    } finally {
      await db.delete(users).where(inArray(users.id, [guest, member]));
    }
  },
);

test.skipIf(process.env.GRADUS_PLANNING_INTEGRATION !== "1")(
  "仅精选目录允许手动加入，审核失败不入库，重复加入不增加检索数或覆盖个人评价", async () => {
    const id = crypto.randomUUID(), other = crypto.randomUUID(), email = id + "@local.test";
    const [seed] = courses;
    const fetch = spyOn(guard, "safeFetch").mockImplementation(async () => new Response(seed.markers.join(" ")));
    try {
      await db.insert(users).values([{ id, email, passwordHash: "fixture" },
        { id: other, email: other + "@local.test", passwordHash: "fixture" }]);
      const cookie = "__Host-session=" + await signSession({ sub: id, email, name: "用户" });
      const save = (url: string) => POST(new NextRequest(endpoint, { method: "POST", headers: { cookie },
        body: JSON.stringify({ action: "addCourse", url, userId: other }) }));
      const list = async () => (await GET(new NextRequest(endpoint, { headers: { cookie } }))).json();
      expect((await save(seed.url + "?extra=1")).status).toBe(400);
      expect(fetch).not.toHaveBeenCalled();
      fetch.mockResolvedValueOnce(new Response("页面可访问"));
      expect((await save(seed.url)).status).toBe(422);
      expect(await list()).toMatchObject({ items: [] });
      expect((await save(seed.url)).status).toBe(200);
      expect((await PATCH(new NextRequest(endpoint, { method: "PATCH", headers: { cookie },
        body: JSON.stringify({ url: seed.url, rating: "ended" }) }))).status).toBe(200);
      expect((await save(seed.url)).status).toBe(200);
      expect(await list()).toMatchObject({ items: [{ hits: 0, rating: "ended", checkStatus: "material" }] });
      const item = { url: seed.url, type: "course", title: seed.title, trust_level: "verified",
        study_material: true, content_status: "available", last_checked_at: new Date().toISOString(),
        verification_version: 1, url_status: "ok", http_status: 200 } as const;
      expect((await collectSearchResources(other, [item])).ratings.size).toBe(0);
      expect((await collectSearchResources(id, [item])).excluded.has(seed.url)).toBe(true);
    } finally {
      fetch.mockRestore();
      await db.delete(users).where(inArray(users.id, [id, other]));
    }
  },
);
