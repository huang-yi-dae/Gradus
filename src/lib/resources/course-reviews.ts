import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { courseReviews as reviews, learningResources as library, users } from "@/lib/db/schema";
import { validateResources } from "@/lib/resource-validator";
import { verifiedForLibrary } from "./library-candidates";
import type { Course } from "./course-catalog";
import { publicCoursePattern, publicCourseUrl, type ReviewAction, type ReviewRow } from "./course-review-policy";

const { url, decision, details } = reviews;

// 只在管理员审核时执行。主键 (user_id, url) 保证同一账号只计一次，库外只返回达标的公开网址。
function eligible(target?: string) {
  const fresh = sql`${library.usable} AND ${library.checkStatus} = 'open'
    AND ${library.checkedAt} > now() - interval '7 days'`;
  return db.select({ url: library.url }).from(library)
    .innerJoin(users, eq(users.id, library.userId))
    .leftJoin(reviews, eq(url, library.url))
    .where(and(isNull(url), eq(users.status, "active"),
      sql`(${users.passwordHash} <> '' OR ${users.watchaOpenId} IS NOT NULL)`,
      sql`${library.hits} > 0 AND length(${library.url}) <= 300 AND ${library.url} ~ ${publicCoursePattern.source}`,
      target ? eq(library.url, target) : undefined))
    .groupBy(library.url)
    .having(sql`count(*) filter (where ${fresh}) >= 3
      AND count(*) filter (where ${fresh} AND ${library.rating} = 'helpful') >= 2
      AND count(*) filter (where ${library.rating} IN ('outdated', 'ended')
        OR ${library.checkStatus} IN ('ended','closed','missing')) = 0`)
    .orderBy(library.url);
}

export async function reviewQueue(): Promise<ReviewRow[]> {
  const pending = await eligible();
  const decided = await db.select({ url, decision, details }).from(reviews).orderBy(desc(reviews.reviewedAt));
  return [
    ...pending.map((item) => ({ ...item, decision: "pending" as const, details: null })),
    ...decided,
  ].filter((item) => publicCourseUrl(item.url));
}

export async function publishedCourses(target?: string): Promise<Course[]> {
  if (target !== undefined && !publicCourseUrl(target)) return [];
  const rows = await db.select({ url, details }).from(reviews)
    .where(and(eq(decision, "approved"), target !== undefined ? eq(url, target) : undefined)).orderBy(url);
  return rows.flatMap((row) => row.details && publicCourseUrl(row.url)
    ? [{ ...row.details, url: row.url, refs: [], markers: [] }] : []);
}

export async function decideCourse(input: ReviewAction) {
  const address = input.url;
  if (!publicCourseUrl(address)) return "conflict";
  if (input.action === "withdraw") {
    const changed = await db.update(reviews).set({ decision: "rejected", details: null, reviewedAt: new Date() })
      .where(and(eq(url, address), eq(decision, "approved"))).returning({ url });
    return changed.length ? "ok" : "conflict";
  }
  if (input.action === "reopen") {
    const changed = await db.delete(reviews).where(and(eq(url, address), eq(decision, "rejected"))).returning({ url });
    return changed.length ? "ok" : "conflict";
  }
  if (!(await eligible(address)).length) return "conflict";
  if (input.action === "approve") {
    const [item] = await validateResources([{ title: input.details.title, url: address, type: "course", trust_level: "verified" }]);
    if (item.url_status !== "ok" || item.content_status !== "available" || !verifiedForLibrary(item)) return "unavailable";
  }

  // 在写入语句的快照中重查反馈，避免网络复核期间的撤回被漏掉。
  const approved = input.action === "approve";
  const metadata = approved ? JSON.stringify(input.details) : null;
  const saved = await db.insert(reviews).select(sql`
    select candidate.url, ${approved ? "approved" : "rejected"}::text, ${metadata}::jsonb, now()
    from (${eligible(address)}) candidate where true
  `).onConflictDoNothing().returning({ url });
  return saved.length ? "ok" : "conflict";
}
