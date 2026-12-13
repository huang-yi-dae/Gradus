import { and, desc, eq, inArray, lte, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { courseReviews, learningResources as library } from "@/lib/db/schema";
import { getDomainAuthority, type ValidatedResource } from "@/lib/resource-validator";
import { basePriority } from "./resource-priority";
import { libraryCandidates, libraryStatus, libraryUrl, verifiedForLibrary } from "./library-candidates";
import { excludesRecommendation, type ResourceRating } from "./resource-rating";

function keepConfirmedWarning(value: ReturnType<typeof sql> | string) {
  return sql<string>`case when ${value} = 'unknown' and ${library.checkStatus} in ('ended','closed','missing')
    then ${library.checkStatus} else ${value} end`;
}

export async function collectSearchResources(userId: string, items: ValidatedResource[], origin: "search" | "manual" = "search") {
  const checkedAt = new Date();
  const { valid, unavailable } = libraryCandidates(items);
  const excluded = new Set<string>();
  const ratings = new Map<string, ResourceRating>();
  if (valid.length) {
    const hits = origin === "search" ? 1 : 0;
    const rows = valid.map((item) => ({ ...item, userId, hits, usable: true, lastVerifiedAt: checkedAt, checkedAt }));
    const saved = await db.insert(library).values(rows).onConflictDoUpdate({
      target: [library.userId, library.url],
      set: {
        hits: sql`${library.hits} + excluded.hits`, title: sql`excluded.title`, kind: sql`excluded.kind`,
        lastVerifiedAt: sql`greatest(${library.lastVerifiedAt}, excluded.last_verified_at)`,
        checkedAt: sql`greatest(${library.checkedAt}, excluded.checked_at)`,
        checkStatus: sql`case when ${library.checkedAt} > excluded.checked_at then ${library.checkStatus} else excluded.check_status end`,
        usable: sql`case when ${library.checkedAt} > excluded.checked_at then ${library.usable} else true end`,
      },
    }).returning({ url: library.url, rating: library.rating, usable: library.usable });
    for (const row of saved) {
      if (!row.usable || excludesRecommendation(row.rating)) excluded.add(row.url);
      if (row.rating) ratings.set(row.url, row.rating);
    }
  }
  if (unavailable.size) {
    const cases = [...unavailable].map(([url, status]) => sql`when ${url} then ${status}::text`);
    const checkStatus = sql`case ${library.url} ${sql.join(cases, sql` `)} end`;
    await db.update(library).set({ usable: false, checkedAt, checkStatus: keepConfirmedWarning(checkStatus) }).where(and(
      eq(library.userId, userId), inArray(library.url, [...unavailable.keys()]), lte(library.checkedAt, checkedAt),
    ));
  }
  return { excluded, ratings };
}

export async function rateLibraryResource(userId: string, url: string, rating: ResourceRating | null) {
  const [saved] = await db.update(library).set({ rating }).where(and(eq(library.userId, userId), eq(library.url, url)))
    .returning({ rating: library.rating });
  return saved;
}

// 复检只刷新已收录记录，不增加检索命中次数。
export async function refreshLibraryResource(userId: string, original: string, item: ValidatedResource, checkedAt: Date) {
  const url = libraryUrl(original);
  if (!url) return;
  const usable = verifiedForLibrary(item);
  const [saved] = await db.update(library).set({ usable, checkedAt, checkStatus: keepConfirmedWarning(libraryStatus(item)), lastVerifiedAt: usable ? checkedAt : undefined })
    .where(and(eq(library.userId, userId), eq(library.url, url), lte(library.checkedAt, checkedAt)))
    .returning({ usable: library.usable, checkedAt: library.checkedAt, checkStatus: library.checkStatus });
  return saved;
}

export async function listLearningResources(userId: string, query: string, offset: number) {
  const { url, title, platform, kind, firstVerifiedAt, lastVerifiedAt, checkedAt, hits, usable } = library;
  const rows = await db.select({ url, title, platform, kind, firstVerifiedAt, lastVerifiedAt, checkedAt, hits, usable,
    rating: library.rating, checkStatus: library.checkStatus, reviewed: courseReviews.decision })
    .from(library).leftJoin(courseReviews, and(eq(courseReviews.url, url), eq(courseReviews.decision, "approved")))
    .where(and(eq(library.userId, userId), query
      ? sql`position(lower(${query}) in lower(${title} || ' ' || ${url})) > 0` : undefined))
    .orderBy(desc(lastVerifiedAt), url).limit(31).offset(offset);
  return { items: rows.slice(0, 30).map(({ reviewed, ...row }) => ({
    ...row, baseTier: basePriority(row.url, getDomainAuthority(row.url).authority_score, reviewed === "approved"),
  })), hasMore: rows.length > 30 };
}
