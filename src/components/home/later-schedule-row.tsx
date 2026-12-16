"use client";

import { useChinese } from "@/components/i18n/use-chinese";

import { Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { SubtaskWithTask } from "@/lib/api/tasks";
import { T, bloomChromatic, bloomChromaticText } from "@/lib/design-tokens";
import { deepHoursOf } from "@/lib/workload";
import { cn } from "@/utils/utils";
import { bloomOf } from "./subtask-line-model";
import { getSubtaskDateRange } from "./subtask-row";

interface Props {
  row: SubtaskWithTask;
  selected: boolean;
  marked: boolean;
  onOpen: () => void;
  onToggle: (event: React.MouseEvent) => void;
}

export function LaterScheduleRow({ row, selected, marked, onOpen, onToggle }: Props) {
  const zh = useChinese();
  const { t } = useTranslation();
  const { level, config, known } = bloomOf(row);
  const color = known ? bloomChromatic(level) : T.lineCheck;
  const textColor = known ? bloomChromaticText(level) : T.subtle;
  const range = getSubtaskDateRange(row);

  return (
    <div
      id={`subtask-card-${row.id}`}
      role="button"
      tabIndex={0}
      aria-label={row.title}
      aria-current={selected ? "true" : undefined}
      onClick={onOpen}
      onKeyDown={(event) => {
        if (event.target === event.currentTarget && event.key === "Enter") {
          event.preventDefault();
          onOpen();
        }
      }}
      className={cn(
        "group grid cursor-pointer grid-cols-[8px_22px_minmax(0,1fr)_auto] items-center gap-3",
        "border-b border-bd-card py-3 transition-colors duration-[.16s]",
        "hover:bg-cream-light focus-visible:bg-cream-light focus-visible:outline-none",
        "pl-4 pr-4",
        marked && "bg-cream-light",
      )}
    >
      <span className="h-10 w-2" style={{ background: color }} aria-hidden="true" />
      <button
        type="button"
        role="checkbox"
        aria-checked={row.completed}
        aria-label={row.completed ? t("timelineCard.markUndone") : t("timelineCard.markDone")}
        onClick={(event) => { event.stopPropagation(); onToggle(event); }}
        className="grid size-[22px] shrink-0 place-items-center border border-ink text-micro font-bold transition-colors duration-[.16s] hover:bg-ink hover:text-cream"
        style={row.completed ? { background: T.ink, color: T.bg } : undefined}
      >
        {row.completed ? <Check size={12} strokeWidth={2} aria-hidden="true" /> : null}
      </button>
      <div className="min-w-0">
        <h4 className={cn("truncate text-body font-bold", row.completed ? "text-text-3 line-through decoration-bd-check" : "text-ink group-hover:text-error")}>
          {row.title}
        </h4>
        <p className="mt-0.5 truncate text-body-sm text-text-2">
          {row.taskTitle}{range ? ` · ${range}` : ""}
        </p>
      </div>
      <div className="text-right">
        <b className="block text-caption font-bold whitespace-nowrap" style={{ color: textColor }}>
          {known ? (zh ? `第 ${level} 阶 · ${config.name}` : `L${level} ${config.name}`) : "层级未标注"}
        </b>
        <span className="mt-0.5 block font-mono text-caption whitespace-nowrap text-text-3">
          {deepHoursOf(row).hours}{zh ? " 小时/天" : "h/天"}
        </span>
      </div>
    </div>
  );
}
