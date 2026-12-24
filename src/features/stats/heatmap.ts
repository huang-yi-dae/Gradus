/**
 * 近 N 天学习活跃热力图计算（借鉴 GitHub Contribution Heatmap）：
 * 从已完成子任务的 completedAt 按本地自然日聚合，输出 0–3 四档强度。
 */

export interface HeatmapCell {
  dateKey: string;
  count: number;
  level: 0 | 1 | 2 | 3;
  isToday: boolean;
}

function toLocalKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function buildStudyHeatmap(
  completedAtList: Array<Date | string | null | undefined>,
  days = 35,
  now = Date.now(),
): HeatmapCell[] {
  const counts = new Map<string, number>();
  for (const raw of completedAtList) {
    if (!raw) continue;
    const d = raw instanceof Date ? raw : new Date(raw);
    if (Number.isNaN(d.getTime())) continue;
    const key = toLocalKey(d);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const todayKey = toLocalKey(today);

  const cells: HeatmapCell[] = [];
  for (let offset = days - 1; offset >= 0; offset--) {
    const d = new Date(today);
    d.setDate(today.getDate() - offset);
    const dateKey = toLocalKey(d);
    const count = counts.get(dateKey) ?? 0;
    const level: 0 | 1 | 2 | 3 = count === 0 ? 0 : count === 1 ? 1 : count === 2 ? 2 : 3;
    cells.push({
      dateKey,
      count,
      level,
      isToday: dateKey === todayKey,
    });
  }
  return cells;
}
