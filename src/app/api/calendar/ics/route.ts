import { requireAuth } from "@/lib/auth";
import { buildCalendarIcs } from "@/lib/calendar/ics";
import { getSubtasksWithTaskByUser } from "@/lib/db/queries";
import type { SubtaskWithTask } from "@/lib/api/tasks";

export async function GET(request: Request) {
  const auth = await requireAuth(request);
  if (!auth.ok) return auth.response;
  const subtasks = await getSubtasksWithTaskByUser(auth.userId);
  const rows: SubtaskWithTask[] = subtasks.map((row) => ({
    ...row,
    taskStartDate: row.taskStartDate?.toISOString() ?? null,
    taskCreatedAt: row.taskCreatedAt.toISOString(),
  }));
  return new Response(buildCalendarIcs(rows), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="gradus.ics"',
      "Cache-Control": "private, no-store",
    },
  });
}
