import { expect, spyOn, test } from "bun:test";
import { eq, inArray } from "drizzle-orm";
import { NextRequest } from "next/server";
import { signSession } from "@/lib/auth/jwt";
import { db } from "@/lib/db/client";
import { courseReviews, learningResources, users } from "@/lib/db/schema";
import * as guard from "@/lib/ssrf-guard";
import { adminConfigFingerprint } from "@/lib/auth/admin-config";
import { collectSearchResources, rateLibraryResource } from "@/lib/resources/learning-library";
import { publishedCourses, reviewQueue } from "@/lib/resources/course-reviews";
import { publicCourseUrl, reviewSchema } from "@/lib/resources/course-review-policy";
import { GET as library, POST as save } from "@/app/api/resources/library/route";
import { GET, PATCH } from "./route";

const endpoint = "https://local.test/api/admin/courses";
const details = { title: "线性代数基础", tags: ["矩阵入门"], language: "zh", level: "beginner" };
const url = "https://www.icourse163.org/course/TEST-" + Date.now();
test("只接收公开详情页和人工整理的字段", async () => {
  expect((await GET(new NextRequest(endpoint))).status).toBe(401);
  expect((await PATCH(new NextRequest(endpoint, { method: "PATCH" }))).status).toBe(401);
  for (const bad of [url + "?key=abc", url + "#notes", url.replace("www.", "me."), url + "/invite",
    "http://www.icourse163.org/course/TEST-987123", "https://www.coursera.org.evil.test/learn/abc"]) {
    expect(publicCourseUrl(bad)).toBeFalse();
  }
  expect(reviewSchema.safeParse({ url, action: "approve", details: { ...details, userId: "x" } }).success).toBeFalse();
});

test.skipIf(process.env.GRADUS_PLANNING_INTEGRATION !== "1")(
  "公开候选按用户去重，排除游客、过期、低票和负反馈，复核及撤回不会公开个人数据", async () => {
    const ids = Array.from({ length: 5 }, () => crypto.randomUUID());
    const [one, two, three, guest, banned] = ids;
    const fetch = spyOn(guard, "safeFetch").mockImplementation(async () => new Response("正在开课"));
    const entry = { url, title: "不应公开的个人标题", type: "link", trust_level: "verified",
      content_status: "available", last_checked_at: new Date().toISOString(), url_status: "ok",
      http_status: 200, verification_version: 1 } as const;
    const has = async () => (await reviewQueue()).some((row) => row.url === url);
    const hit = (id: string) => collectSearchResources(id, [entry]);
    const rate = (id: string, value: "helpful" | "ended" | null) => rateLibraryResource(id, url, value);
    const session = async (sub: string, email: string) => "__Host-session=" + await signSession({
      sub, email, name: "测试", adminConfig: adminConfigFingerprint(sub),
    });
    const userCookie = await session(one, one + "@local.test");
    const request = (cookie: string, action?: string, address = url) => new NextRequest(endpoint, {
      headers: { cookie }, method: action ? "PATCH" : "GET",
      body: action ? JSON.stringify({ action, url: address, details: action === "approve" ? details : undefined }) : undefined,
    });
    const admin = process.env.ADMIN_USER_ID === "review-fixture" && process.env.ADMIN_EMAIL === "reviewer@local.test";
    const cleanup: string[] = [...ids];
    try {
      await db.insert(users).values(ids.map((id) => ({ id, email: id + (id === guest ? "@anon.local" : "@local.test"),
        status: id === banned ? "banned" : "active", passwordHash: id === guest ? "" : "fixture" })));
      expect((await GET(request(userCookie))).status).toBe(403);
      expect((await PATCH(request(userCookie, "approve"))).status).toBe(403);
      for (const id of [one, one, one, two, guest, banned]) await hit(id);
      await rate(one, "helpful");
      await rate(two, "helpful");
      expect(await has()).toBeFalse();
      await collectSearchResources(three, [entry], "manual");
      expect(await has()).toBeFalse();
      await hit(three);
      expect(await has()).toBeTrue();
      await db.update(learningResources).set({ checkedAt: new Date(0) }).where(eq(learningResources.userId, three));
      expect(await has()).toBeFalse();
      await hit(three);
      await rate(three, "ended");
      expect(await has()).toBeFalse();
      await rate(three, null);
      await rate(one, null);
      expect(await has()).toBeFalse();
      await rate(one, "helpful");
      if (!admin) return;
      await db.insert(users).values({ id: "review-fixture", email: "reviewer@local.test", passwordHash: "fixture" });
      cleanup.push("review-fixture");
      const token = await session("review-fixture", "reviewer@local.test");
      const decide = async (action: string, address = url) => (await PATCH(request(token, action, address))).status;
      const queue = await (await GET(request(token))).json();
      expect(queue.find((row: { url: string }) => row.url === url)).toEqual({ url, decision: "pending", details: null });
      expect(await publishedCourses(url)).toHaveLength(0);
      expect(await decide("approve", url + "6")).toBe(409);
      expect(fetch).not.toHaveBeenCalled();
      fetch.mockResolvedValueOnce(new Response("当前开课已结束"));
      expect(await decide("approve")).toBe(422);
      fetch.mockImplementationOnce(async () => { await rate(one, null); return new Response("正在开课"); });
      expect(await decide("approve")).toBe(409);
      await rate(one, "helpful");
      expect(await decide("approve")).toBe(200);
      expect(await publishedCourses("")).toHaveLength(0);
      expect(await decide("reject")).toBe(409);
      const lib = "https://local.test/api/resources/library";
      const headers = { cookie: userCookie };
      const directory = await (await library(new NextRequest(lib + "?catalog=1", { headers }))).json();
      expect(directory).toContainEqual({ url, ...details, markers: [], refs: [] });
      const add = () => save(new NextRequest(lib, { headers, method: "POST", body: JSON.stringify({ url, action: "addCourse" }) }));
      expect((await add()).status).toBe(200);
      expect(await (await library(new NextRequest(lib, { headers }))).json()).toMatchObject({
        items: [{ url, hits: 3, baseTier: "B", rating: "helpful" }],
      });
      expect(await decide("withdraw")).toBe(200);
      expect(await publishedCourses(url)).toHaveLength(0);
      expect((await add()).status).toBe(400);
      expect(await decide("reopen")).toBe(200);
      expect(await decide("reject")).toBe(200);
      expect(await decide("approve")).toBe(409);
    } finally {
      fetch.mockRestore();
      if (admin) await db.delete(courseReviews).where(eq(courseReviews.url, url));
      await db.delete(users).where(inArray(users.id, cleanup));
    }
  },
);
