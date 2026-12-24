import { and, asc, desc, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { tasks, subtasks, users } from "@/lib/db/schema";
import type { CertificateCodeParts } from "@/lib/certificate/code";

/**
 * 证书编号反查：用编号里的任务头、任务尾与用户头做前缀/后缀匹配。
 * 编号由任务 id 与用户 id 派生，所以这里只认这几段，不建额外的证书表。
 */

export interface CertificateSubtaskLine {
  title: string;
  description: string | null;
  completed: boolean;
  durationDays: number;
  deepWorkHours: number | null;
  bloomLevel: number | null;
}

export interface CertificateRecord {
  taskId: string;
  taskTitle: string;
  taskStatus: string;
  startDate: Date | null;
  createdAt: Date;
  totalDays: number;
  ownerName: string;
  ownerEmailMasked: string | null;
  subtasks: CertificateSubtaskLine[];
}

/** `huangyi@example.com` → `hu****@example.com`：反查页是公开的，邮箱只留域名。 */
export function maskEmail(email: string | null): string | null {
  if (!email) return null;
  const [local, domain] = email.split("@");
  if (!domain) return null;
  const head = local.slice(0, 2);
  return `${head}${"*".repeat(Math.max(2, local.length - 2))}@${domain}`;
}

export async function findCertificateByCode(parts: CertificateCodeParts): Promise<CertificateRecord | null> {
  const [row] = await db
    .select({
      taskId: tasks.id,
      taskTitle: tasks.title,
      taskStatus: tasks.status,
      startDate: tasks.startDate,
      createdAt: tasks.createdAt,
      totalDays: tasks.totalDays,
      ownerName: users.name,
      ownerEmail: users.email,
    })
    .from(tasks)
    .innerJoin(users, eq(tasks.userId, users.id))
    .where(
      and(
        sql`lower(replace(${tasks.id}::text, '-', '')) like lower(${`${parts.taskHead}%`})`,
        sql`lower(replace(${tasks.id}::text, '-', '')) like lower(${`%${parts.taskTail}`})`,
        sql`lower(replace(${users.id}, '-', '')) like lower(${`${parts.ownerHead}%`})`
      )
    )
    .orderBy(desc(tasks.createdAt))
    .limit(1);

  if (!row) return null;

  const lines = await db
    .select({
      title: subtasks.title,
      description: subtasks.description,
      completed: subtasks.completed,
      durationDays: subtasks.durationDays,
      deepWorkHours: subtasks.deepWorkHours,
      bloomLevel: subtasks.bloomLevel,
    })
    .from(subtasks)
    .where(eq(subtasks.taskId, row.taskId))
    .orderBy(asc(subtasks.sortOrder));

  return {
    taskId: row.taskId,
    taskTitle: row.taskTitle,
    taskStatus: row.taskStatus,
    startDate: row.startDate,
    createdAt: row.createdAt,
    totalDays: row.totalDays,
    ownerName: row.ownerName?.trim() || "匿名学习者",
    ownerEmailMasked: maskEmail(row.ownerEmail),
    subtasks: lines,
  };
}
