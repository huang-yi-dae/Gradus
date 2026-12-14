"use client";

import { useChinese } from "@/components/i18n/use-chinese";
import { planArchiveLabels } from "@/i18n/plan-archive";
import type { TaskWithSubtasks } from "@/lib/api/tasks";
import { T } from "@/lib/design-tokens";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Heading } from "@/components/ui/heading";

interface ArchivedPlansSectionProps {
  tasks: TaskWithSubtasks[];
  busyIds: Set<string>;
  onSelectTask: (id: string) => void;
  onRestore: (id: string) => void;
}

export function ArchivedPlansSection({ tasks, busyIds, onSelectTask, onRestore }: ArchivedPlansSectionProps) {
  const zh = useChinese();
  const labels = planArchiveLabels(zh);
  if (tasks.length === 0) return null;
  return (
    <section aria-label={labels.library} className="mt-8 border-t-2 border-ink pt-5">
      <Heading level={2} className="font-chromatic text-title-lg">{labels.library}</Heading>
      <p className="mt-1 text-body-sm text-text-2">
        {zh ? "归档计划不占学习计划名额，仍可随时查阅。" : "Archived plans do not use plan slots and remain available to review."}
      </p>
      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
        {tasks.map((task) => (
          <Card key={task.id} size="sm" tone="soft" className="gap-3 rounded-none p-5 opacity-70 shadow-none" style={{ borderColor: T.lineCheck, background: "transparent" }}>
            <Heading level={3} className="line-clamp-2 font-chromatic text-title-md text-ink">{task.title}</Heading>
            <span className="font-mono text-body-sm text-text-3">{labels.archived}</span>
            <div className="mt-auto flex flex-wrap gap-2">
              <Button size="xs" variant="outline" className="rounded-none" disabled={busyIds.has(task.id)} onClick={() => onSelectTask(task.id)}>{labels.view}</Button>
              <Button size="xs" variant="link" className="h-auto rounded-none px-1" disabled={busyIds.has(task.id)} onClick={() => onRestore(task.id)}>{labels.restore}</Button>
            </div>
          </Card>
        ))}
      </div>
    </section>
  );
}
