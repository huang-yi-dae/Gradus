import { and, count, eq } from "drizzle-orm";
import { mergeLibrary } from "@/lib/resources/merge-library";
import { db } from "@/lib/db/client";
import {
  aiCreditGrants,
  aiUsageReservations,
  learningResources,
  notifications,
  tasks,
  users,
} from "@/lib/db/schema";
import { isTempAccount } from "./temp-account";

/**
 * 游客数据迁移。
 *
 * 登录/注册成功后不再自动吞掉临时访客账号：先记下游客 id（短期 cookie），
 * 由前端询问用户是否把任务迁移到新账号，再回调 `/api/user/guest-migration`。
 * 这样「换账号后发现任务被悄悄合走」就不会发生。
 */
export const GUEST_PENDING_COOKIE = "gradus_guest_pending";
const PENDING_MAX_AGE_SECONDS = 60 * 15;

export type GuestPendingSummary = { tasks: number; notifications: number; resources: number };

export function readPendingGuestId(request: Request): string | null {
  const header = request.headers.get("cookie");
  if (!header) return null;
  for (const part of header.split(/;\s*/)) {
    const eqIndex = part.indexOf("=");
    if (eqIndex <= 0) continue;
    if (part.slice(0, eqIndex).trim() === GUEST_PENDING_COOKIE) {
      return part.slice(eqIndex + 1).trim() || null;
    }
  }
  return null;
}

export function buildSetPendingGuestCookie(guestId: string): string {
  return [
    `${GUEST_PENDING_COOKIE}=${guestId}`,
    `Max-Age=${PENDING_MAX_AGE_SECONDS}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    "Secure",
  ].join("; ");
}

export function buildClearPendingGuestCookie(): string {
  return [
    `${GUEST_PENDING_COOKIE}=`,
    "Max-Age=0",
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    "Secure",
  ].join("; ");
}

/** 游客账号仍存在、是临时身份、且不是当前账号时才算待迁移。 */
async function migratableGuest(guestId: string, targetId: string) {
  if (!guestId || guestId === targetId) return null;
  const [guest] = await db.select().from(users).where(eq(users.id, guestId)).limit(1);
  if (!guest || guest.id === targetId || !isTempAccount(guest)) return null;
  return guest;
}

async function countRows(userId: string): Promise<GuestPendingSummary> {
  const [taskRows, notificationRows, [library]] = await Promise.all([
    db.select({ id: tasks.id }).from(tasks).where(eq(tasks.userId, userId)),
    db.select({ id: notifications.id }).from(notifications).where(eq(notifications.userId, userId)),
    db.select({ size: count() }).from(learningResources).where(eq(learningResources.userId, userId)),
  ]);
  return { tasks: taskRows.length, notifications: notificationRows.length, resources: library.size };
}

/** 登录/注册完成后调用：有数据就留待用户确认；没有数据直接清掉游客账号。 */
export async function settleGuestAfterAuth(
  guestId: string,
  targetId: string,
): Promise<boolean> {
  const guest = await migratableGuest(guestId, targetId);
  if (!guest) return false;
  const summary = await countRows(guest.id);
  const grants = await db
    .select({ id: aiCreditGrants.id })
    .from(aiCreditGrants)
    .where(eq(aiCreditGrants.userId, guest.id));
  if (summary.tasks === 0 && summary.notifications === 0 && summary.resources === 0 && grants.length === 0) {
    await db.delete(users).where(eq(users.id, guest.id));
    return false;
  }
  return true;
}

export async function guestPendingSummary(
  guestId: string,
  targetId: string,
): Promise<GuestPendingSummary | null> {
  const guest = await migratableGuest(guestId, targetId);
  return guest ? countRows(guest.id) : null;
}

/** 把游客账号的任务、通知与额度记录迁到当前账号，然后删掉游客账号。 */
export async function migrateGuestData(
  guestId: string,
  targetId: string,
): Promise<GuestPendingSummary | null> {
  const guest = await migratableGuest(guestId, targetId);
  if (!guest) return null;
  const summary = await countRows(guest.id);

  await db.transaction(async (tx) => {
    await tx
      .update(tasks)
      .set({ userId: targetId, updatedAt: new Date() })
      .where(eq(tasks.userId, guest.id));
    await tx.update(notifications).set({ userId: targetId }).where(eq(notifications.userId, guest.id));
    await tx
      .update(aiUsageReservations)
      .set({ userId: targetId })
      .where(eq(aiUsageReservations.userId, guest.id));

    // trial / legacy 额度每个账号只有一条，撞上已有记录时保留目标账号那份。
    const grants = await tx.select().from(aiCreditGrants).where(eq(aiCreditGrants.userId, guest.id));
    for (const grant of grants) {
      if (grant.source === "trial" || grant.source === "legacy") {
        const [duplicate] = await tx
          .select({ id: aiCreditGrants.id })
          .from(aiCreditGrants)
          .where(and(eq(aiCreditGrants.userId, targetId), eq(aiCreditGrants.source, grant.source)))
          .limit(1);
        if (duplicate) {
          await tx
            .update(aiCreditGrants)
            .set({ userId: targetId, source: `merged_${grant.source}`, remaining: 0 })
            .where(eq(aiCreditGrants.id, grant.id));
          continue;
        }
      }
      await tx.update(aiCreditGrants).set({ userId: targetId }).where(eq(aiCreditGrants.id, grant.id));
    }

    await mergeLibrary(tx, guest.id, targetId);
    await tx.delete(users).where(eq(users.id, guest.id));
  });

  return summary;
}

/** 用户选择不迁移：删掉游客账号及其数据（外键级联）。 */
export async function discardGuestAccount(
  guestId: string,
  targetId: string,
): Promise<boolean> {
  const guest = await migratableGuest(guestId, targetId);
  if (!guest) return false;
  await db.delete(users).where(eq(users.id, guest.id));
  return true;
}
