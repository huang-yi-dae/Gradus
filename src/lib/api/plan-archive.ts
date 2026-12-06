import { request } from "@/lib/api/request";

export async function updatePlanArchive(taskId: string, archived: boolean) {
  const response = await request(`/api/tasks/${encodeURIComponent(taskId)}/archive`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ archived }),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) return { ok: false, code: data?.code } as const;
  return { ok: true, archivedAt: data.archivedAt ? new Date(data.archivedAt) : null } as const;
}
