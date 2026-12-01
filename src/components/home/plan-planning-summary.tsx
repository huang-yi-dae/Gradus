import type { PlanningBrief } from "@/lib/ai/planning-brief";
import { planTotalHours, type WorkloadRow } from "@/lib/workload";

interface Props {
  brief: Partial<PlanningBrief>;
  subtasks: Array<WorkloadRow & { startDay: number }>;
}

export function PlanPlanningSummary({ brief, subtasks }: Props) {
  const coverage = subtasks.length > 0 && subtasks.every((item) =>
    typeof item.deepWorkHours === "number" && item.deepWorkHours > 0);
  const days = new Map<number, number>();
  if (coverage) for (const { startDay, durationDays, deepWorkHours } of subtasks) {
    for (let day = startDay; day < startDay + (durationDays ?? 1); day++) {
      days.set(day, (days.get(day) ?? 0) + (deepWorkHours ?? 0));
    }
  }
  const duration = subtasks.reduce((max, row) => Math.max(max, row.startDay + (row.durationDays ?? 1)), 0);
  const total = coverage ? planTotalHours(subtasks) : null;
  const hours = (value: number | null) => value === null ? "未估算" : `${value.toFixed(1)} 小时`;

  return (
    <div className="space-y-2 text-body-sm text-text-2">
      {brief.targetDate && <p>目标日期 {brief.targetDate}</p>}
      <p>预计总工时 {hours(total)} · 最长单日 {hours(coverage ? Math.max(0, ...days.values()) : null)}</p>
      <p>平均每周 {hours(total !== null && duration > 0 ? total * 7 / duration : null)}
        {brief.weeklyHours !== undefined && `（可用 ${brief.weeklyHours} 小时／周）`}
      </p>
      {!!brief.assumptions?.length && <p>关键假设 {brief.assumptions.join("；")}</p>}
      {!!brief.milestones?.length && (
        <ul className="space-y-1">
          {brief.milestones.map((milestone) => (
            <li key={milestone.startDay}>
              第 {milestone.startDay + milestone.durationDays} 天 · {milestone.title} · {milestone.successCriteria}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
