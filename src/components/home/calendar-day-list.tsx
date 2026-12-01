import type { SubtaskWithTask } from "@/lib/api/tasks";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export function CalendarDayList({ items, onOpen, emptyMessage }: {
  items: SubtaskWithTask[];
  onOpen: (item: SubtaskWithTask) => void;
  emptyMessage: string;
}) {
  if (!items.length) return <p className="text-body text-text-2">{emptyMessage}</p>;
  return (
    <ul className="space-y-2">
      {items.map((row) => (
        <li key={row.id}>
          <Card size="sm" tone="soft" className="gap-1 p-3">
            <Button size="sm" variant="link" className="h-auto justify-start whitespace-normal px-0 text-left"
              onClick={() => onOpen(row)}>
              {row.title}
            </Button>
            <p className="text-body-sm text-text-2">{row.taskTitle}{row.completed ? " · 已完成" : ""}</p>
          </Card>
        </li>
      ))}
    </ul>
  );
}
