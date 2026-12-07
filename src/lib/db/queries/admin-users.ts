import { randomUUID } from "node:crypto";
import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { aiCreditGrants, aiUsageReservations, notifications, tasks as tasksTable, users } from "@/lib/db/schema";
import { ensureSchema } from "@/lib/db/ensure-schema";
import { hashPassword } from "@/lib/auth/password";

/**
 * 管理员后台的账号数据层。
 *
 * 这里只做「读写数据库 + 派生统计」，鉴权与入参校验在 API 路由层完成。
 * 所有写操作都显式递增 `session_version`，让旧会话立即失效。
 */

export type AdminUserStatus = "active" | "banned";

export interface AdminUserRow {
  id: string;
  email: string | null;
  name: string | null;
  status: string;
  membershipTier: string;
  membershipExpiresAt: string | null;
  createdAt: string;
  taskCount: number;
  creditBalance: number;
}

export interface AdminUserTaskRow {
  id: string;
  title: string;
  status: string;
  totalDays: number;
  createdAt: string;
  archivedAt: string | null;
}

const TASK_COUNT_SQL = sql<number>`(
  SELECT COUNT(*)::int FROM tasks WHERE tasks.user_id = users.id
)`;

const CREDIT_BALANCE_SQL = sql<number>`(
  SELECT COALESCE(SUM(g.remaining), 0)::int
    FROM ai_credit_grants g
   WHERE g.user_id = users.id
     AND (g.expires_at IS NULL OR g.expires_at > NOW())
)`;

function toIso(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

export async function listAdminUsers(
  options: { q?: string; limit?: number; includeTemp?: boolean } = {},
): Promise<AdminUserRow[]> {
  await ensureSchema().catch(() => undefined);
  const keyword = options.q?.trim();
  const limit = Math.min(Math.max(options.limit ?? 50, 1), 200);

  // 访客临时账号由 middleware 自动创建，数量远多于真实用户；默认折叠，
  // 否则后台列表会被 temp-xxx@anon.local 淹没。带关键词搜索时不过滤，
  // 让管理员能按邮箱直接定位某个访客号。
  const tempClause = options.includeTemp || keyword
    ? undefined
    : sql`(${users.email} IS NULL OR (${users.email} NOT LIKE 'temp-%' AND ${users.email} NOT LIKE '%@anon.local'))`;

  const keywordClause = keyword
    ? or(
        ilike(users.email, `%${keyword}%`),
        ilike(users.name, `%${keyword}%`),
        ilike(users.id, `%${keyword}%`),
      )
    : undefined;

  const where =
    tempClause && keywordClause ? and(tempClause, keywordClause) : (tempClause ?? keywordClause);

  const rows = await db
    .select({
      id: users.id,
      email: users.email,
      name: users.name,
      status: users.status,
      membershipTier: users.membershipTier,
      membershipExpiresAt: users.membershipExpiresAt,
      createdAt: users.createdAt,
      taskCount: TASK_COUNT_SQL,
      creditBalance: CREDIT_BALANCE_SQL,
    })
    .from(users)
    .where(where)
    .orderBy(desc(users.createdAt))
    .limit(limit);

  return rows.map((row) => ({
    id: row.id,
    email: row.email,
    name: row.name,
    status: row.status ?? "active",
    membershipTier: row.membershipTier,
    membershipExpiresAt: toIso(row.membershipExpiresAt),
    createdAt: toIso(row.createdAt) ?? new Date().toISOString(),
    taskCount: Number(row.taskCount ?? 0),
    creditBalance: Number(row.creditBalance ?? 0),
  }));
}

export async function getAdminUserOverview(userId: string) {
  await ensureSchema().catch(() => undefined);
  const [row] = await db
    .select({
      id: users.id,
      email: users.email,
      name: users.name,
      status: users.status,
      bannedReason: users.bannedReason,
      bannedAt: users.bannedAt,
      membershipTier: users.membershipTier,
      membershipExpiresAt: users.membershipExpiresAt,
      createdAt: users.createdAt,
      lastUsageDate: users.lastUsageDate,
      taskCount: TASK_COUNT_SQL,
      creditBalance: CREDIT_BALANCE_SQL,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!row) return null;

  const taskRows = await db
    .select({
      id: tasksTable.id,
      title: tasksTable.title,
      status: tasksTable.status,
      totalDays: tasksTable.totalDays,
      createdAt: tasksTable.createdAt,
      archivedAt: tasksTable.archivedAt,
    })
    .from(tasksTable)
    .where(eq(tasksTable.userId, userId))
    .orderBy(desc(tasksTable.createdAt))
    .limit(20);

  return {
    user: {
      id: row.id,
      email: row.email,
      name: row.name,
      status: row.status ?? "active",
      bannedReason: row.bannedReason,
      bannedAt: toIso(row.bannedAt),
      membershipTier: row.membershipTier,
      membershipExpiresAt: toIso(row.membershipExpiresAt),
      createdAt: toIso(row.createdAt) ?? new Date().toISOString(),
      lastUsageDate: row.lastUsageDate,
      taskCount: Number(row.taskCount ?? 0),
      creditBalance: Number(row.creditBalance ?? 0),
    },
    tasks: taskRows.map((task) => ({
      id: task.id,
      title: task.title,
      status: task.status,
      totalDays: Number(task.totalDays ?? 0),
      createdAt: toIso(task.createdAt) ?? new Date().toISOString(),
      archivedAt: toIso(task.archivedAt),
    })) satisfies AdminUserTaskRow[],
  };
}

export class AdminAccountError extends Error {
  constructor(
    readonly code: "EMAIL_TAKEN" | "NOT_FOUND" | "PROTECTED",
    message: string,
  ) {
    super(message);
    this.name = "AdminAccountError";
  }
}

export interface CreateAccountInput {
  accountType: "normal" | "temp";
  email?: string;
  password?: string;
  name?: string | null;
  membershipTier: "free" | "pro" | "premium";
  membershipDays: number;
  credits: number;
}

export async function createAdminAccount(input: CreateAccountInput): Promise<AdminUserRow> {
  await ensureSchema().catch(() => undefined);
  const isTemp = input.accountType === "temp";
  const email = isTemp
    ? `temp-admin-${randomUUID().slice(0, 8)}@anon.local`
    : (input.email ?? "").trim();
  const emailLower = email.toLowerCase();

  const existing = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.emailLower, emailLower))
    .limit(1);
  if (existing.length > 0) {
    throw new AdminAccountError("EMAIL_TAKEN", "该邮箱已被注册");
  }

  const id = randomUUID();
  const passwordHash = isTemp ? "" : await hashPassword(input.password ?? "");
  const membershipTier = isTemp ? "free" : input.membershipTier;
  const expiresAt =
    !isTemp && input.membershipDays > 0 && membershipTier !== "free"
      ? new Date(Date.now() + input.membershipDays * 24 * 60 * 60 * 1000)
      : null;

  const [created] = await db
    .insert(users)
    .values({
      id,
      email,
      emailLower,
      name: input.name?.trim() || (isTemp ? "临时测试账号" : null),
      passwordHash,
      membershipTier,
      membershipExpiresAt: expiresAt,
    })
    .returning();

  const credits = isTemp ? 0 : input.credits;
  if (credits > 0) {
    await db.insert(aiCreditGrants).values({
      userId: id,
      source: "admin",
      total: credits,
      remaining: credits,
      expiresAt: null,
    });
  }

  return {
    id: created.id,
    email: created.email,
    name: created.name,
    status: created.status ?? "active",
    membershipTier: created.membershipTier,
    membershipExpiresAt: toIso(created.membershipExpiresAt),
    createdAt: toIso(created.createdAt) ?? new Date().toISOString(),
    taskCount: 0,
    creditBalance: credits > 0 ? credits : 0,
  };
}

/** 访客临时账号判定，与 membership/quota.ts 同口径。 */
export async function getGuestSessionTarget(userId: string) {
  const [row] = await db
    .select({
      id: users.id,
      email: users.email,
      name: users.name,
      passwordHash: users.passwordHash,
      sessionVersion: users.sessionVersion,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  if (!row) return null;
  const isGuest =
    row.passwordHash === "" &&
    (!row.email || row.email.startsWith("temp-") || row.email.includes("@anon.local"));
  return { ...row, isGuest };
}

async function requireTarget(userId: string) {
  const [row] = await db.select({ id: users.id }).from(users).where(eq(users.id, userId)).limit(1);
  if (!row) throw new AdminAccountError("NOT_FOUND", "账号不存在或已被删除");
  return row;
}

/** 重置密码：写新 hash 并递增 session_version，旧会话与旧 cookie 立即失效。 */
export async function resetUserPassword(userId: string, password: string): Promise<void> {
  await requireTarget(userId);
  const passwordHash = await hashPassword(password);
  await db
    .update(users)
    .set({
      passwordHash,
      sessionVersion: sql`${users.sessionVersion} + 1`,
      updatedAt: new Date(),
    })
    .where(eq(users.id, userId));
}

export async function setUserStatus(
  userId: string,
  status: AdminUserStatus,
  reason?: string | null,
): Promise<void> {
  await requireTarget(userId);
  await db
    .update(users)
    .set({
      status,
      bannedAt: status === "banned" ? new Date() : null,
      bannedReason: status === "banned" ? (reason?.trim() || null) : null,
      sessionVersion: sql`${users.sessionVersion} + 1`,
      updatedAt: new Date(),
    })
    .where(eq(users.id, userId));
}

export async function setUserMembership(
  userId: string,
  tier: "free" | "pro" | "premium",
  days: number,
): Promise<void> {
  await requireTarget(userId);
  const expiresAt =
    tier === "free"
      ? null
      : new Date(Date.now() + Math.max(days, 1) * 24 * 60 * 60 * 1000);
  await db
    .update(users)
    .set({ membershipTier: tier, membershipExpiresAt: expiresAt, updatedAt: new Date() })
    .where(eq(users.id, userId));
}

export async function grantUserCredits(userId: string, amount: number): Promise<number> {
  await requireTarget(userId);
  await db.insert(aiCreditGrants).values({
    userId,
    source: "admin",
    total: amount,
    remaining: amount,
    expiresAt: null,
  });
  const [row] = await db
    .select({ balance: CREDIT_BALANCE_SQL })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  return Number(row?.balance ?? 0);
}

/**
 * 彻底删除账号。tasks / resource_checks 依赖外键级联，
 * 其余无外键的旁路表（额度、通知、调用日志）在这里显式清理。
 */
export async function deleteAdminAccount(userId: string): Promise<void> {
  await requireTarget(userId);
  await db.transaction(async (tx) => {
    await tx.delete(aiUsageReservations).where(eq(aiUsageReservations.userId, userId));
    await tx.delete(aiCreditGrants).where(eq(aiCreditGrants.userId, userId));
    await tx.delete(notifications).where(eq(notifications.userId, userId));
    await tx.delete(users).where(eq(users.id, userId));
  });
}
