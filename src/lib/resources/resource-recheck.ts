import { and, asc, eq, lte, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { learningResources, notifications, resourceChecks, subtasks, tasks, type ResourceCheck } from "@/lib/db/schema";
import { isCoursePage } from "@/lib/resource-enrollment";
import { validateResources, type ValidatedResource } from "@/lib/resource-validator";
import { isSafePublicUrl } from "@/lib/ssrf-guard";
import { refreshLibraryResource } from "./learning-library";
import {
  classifyResourceCheck, nextResourceCheckAt, RESOURCE_CHECK_DAY_MS, shouldAlertResourceTransition,
} from "./resource-check-state";

export { nextResourceCheckAt, shouldAlertResourceTransition } from "./resource-check-state";

const MAX_PER_RUN = 20;
const CHECK_LEASE_MS = 5 * 60_000;

function parseResourceItems(raw: string | null): ValidatedResource[] {
  try {
    const value: unknown = JSON.parse(raw ?? "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

export async function syncTaskResourceChecks(userId: string, taskId: string, rows: Array<{ resources: string | null }>) {
  const distinct = new Map<string, ValidatedResource>();
  for (const { resources } of rows) for (const item of parseResourceItems(resources)) {
    if (typeof item?.url === "string" && item.url.length <= 2000 && isSafePublicUrl(item.url)) {
      distinct.set(item.url, item);
    }
  }
  if (!distinct.size) return;
  const now = new Date();
  const records = [...distinct].map(([url, item]) => {
    const { status, evidence, missing } = classifyResourceCheck(item);
    return { userId, taskId, url, status, evidence, missing, checkedAt: now, nextCheckAt: nextResourceCheckAt(status, now) };
  });
  await db.insert(resourceChecks).values(records).onConflictDoUpdate({
    target: [resourceChecks.userId, resourceChecks.url], set: { taskId },
  });
}

const keyOf = (check: ResourceCheck) =>
  and(eq(resourceChecks.userId, check.userId), eq(resourceChecks.url, check.url));

async function applyCheck(check: ResourceCheck, resource: ValidatedResource, lease: Date): Promise<boolean | null> {
  const now = new Date();
  const { status, evidence, missing, reachable } = classifyResourceCheck(resource);
  // 暂时无法连接并不能证明原来的课程状态发生了变化。
  const wasUnavailable = check.missing || check.status === "ended" || check.status === "closed";
  const course = isCoursePage(check.url) || isCoursePage(resource.resolved_url ?? check.url);
  const confirmed = missing || (reachable && (status !== "unknown" || (!course && check.status !== "ended" && check.status !== "closed")));
  const alert = confirmed && ((missing && !check.missing) || shouldAlertResourceTransition(check.status, status))
    && (!check.lastAlertAt || now.getTime() - check.lastAlertAt.getTime() >= RESOURCE_CHECK_DAY_MS);
  return db.transaction(async (tx) => {
    const [record] = await tx.update(resourceChecks).set({
      checkedAt: now, nextCheckAt: nextResourceCheckAt(status, now),
      status: confirmed || !wasUnavailable ? status : check.status,
      evidence: confirmed ? evidence : check.evidence,
      missing: confirmed ? missing : check.missing,
    }).where(and(keyOf(check), eq(resourceChecks.nextCheckAt, lease))).returning();
    if (!record) return null;

    const matches = await tx.select({ id: subtasks.id, taskId: tasks.id, resources: subtasks.resources })
      .from(subtasks).innerJoin(tasks, eq(tasks.id, subtasks.taskId))
      .where(and(eq(tasks.userId, check.userId), sql`position(${check.url} in ${subtasks.resources}) > 0`))
      .for("update", { of: subtasks });
    let link: string | null = null;
    for (const row of matches) {
      const items = parseResourceItems(row.resources);
      if (!items.some((item) => item?.url === check.url)) continue;
      if (!link || row.taskId === record.taskId) link = `/task/${row.taskId}`;
      const updated = items.map((item) => item?.url !== check.url ? item : {
        ...item,
        url_status: confirmed ? resource.url_status ?? "unchecked" : check.missing ? "not_found"
          : wasUnavailable ? item.url_status : resource.url_status ?? "unchecked",
        http_status: resource.http_status,
        resolved_url: confirmed || !wasUnavailable ? resource.resolved_url : item.resolved_url,
        verification_version: resource.verification_version,
        study_material: resource.study_material,
        content_status: confirmed ? status : check.status === "available" ? "unknown" : check.status,
        status_evidence: confirmed ? resource.status_evidence ?? evidence : check.status === "available" ? undefined : check.evidence,
        last_checked_at: now.toISOString(),
      });
      await tx.update(subtasks).set({ resources: JSON.stringify(updated) }).where(eq(subtasks.id, row.id));
    }
    if (!alert || !link) return false;
    await tx.insert(notifications).values({
      id: crypto.randomUUID(), userId: check.userId, type: "system", link,
      title: missing ? "学习资源链接可能已失效" : "学习资源的可学状态有变化",
      content: missing ? "资源页面返回未找到或已移除。可打开计划查看并查找替代资源。"
        : "平台页面出现结课或关闭提示，请核对。可在计划里查找替代资源。",
    });
    await tx.update(resourceChecks).set({ lastAlertAt: now }).where(keyOf(check));
    return true;
  });
}

export async function recheckLibraryEntry(userId: string, url: string, validate = validateResources) {
  const [owned] = await db.select({ url: learningResources.url }).from(learningResources)
    .where(and(eq(learningResources.userId, userId), eq(learningResources.url, url)));
  if (!owned) return null;
  const [registered] = await db.select().from(resourceChecks)
    .where(and(eq(resourceChecks.userId, userId), eq(resourceChecks.url, owned.url)));
  const checkedAt = new Date();
  const [item] = await validate([{ title: "学习资源", type: "link", url: owned.url, trust_level: "verified" }]);
  if (!item) throw new Error("缺少复检结果");
  if (registered) await applyCheck(registered, item, registered.nextCheckAt);
  return refreshLibraryResource(userId, owned.url, item, checkedAt);
}

export async function recheckDueResources(limit = MAX_PER_RUN, validate = validateResources) {
  const max = Number.isFinite(limit) ? Math.min(MAX_PER_RUN, Math.max(0, Math.floor(limit))) : MAX_PER_RUN;
  const result = { checked: 0, alerted: 0, failed: 0 };
  if (!max) return result;
  const now = new Date();
  const lease = new Date(now.getTime() + CHECK_LEASE_MS);
  const due = await db.transaction(async (tx) => {
    const rows = await tx.select().from(resourceChecks).where(lte(resourceChecks.nextCheckAt, now))
      .orderBy(asc(resourceChecks.nextCheckAt)).limit(max).for("update", { skipLocked: true });
    for (const row of rows) await tx.update(resourceChecks).set({ nextCheckAt: lease }).where(keyOf(row));
    return rows;
  });

  for (const row of due) {
    try {
      const [resource] = await validate([{ title: "学习资源", type: "link", url: row.url, trust_level: "verified" }]);
      if (!resource) throw new Error("缺少复检结果");
      const alerted = await applyCheck(row, resource, lease);
      if (alerted) result.alerted += 1;
      if (alerted !== null) await refreshLibraryResource(row.userId, row.url, resource, new Date()).catch(() => {
        console.warn("[resources] could not refresh library entry");
      });
      result.checked += 1;
    } catch {
      result.failed += 1;
    }
  }
  return result;
}
