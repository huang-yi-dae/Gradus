"use client";

import { Search, X } from "lucide-react";
import { Chip } from "@/components/ui/chip";
import { SearchField } from "@/components/ui/input";
import type { PlanStatusFilter } from "@/features/tasks/filter-plans";

interface PlanSearchBarProps {
  query: string;
  onQueryChange: (q: string) => void;
  status: PlanStatusFilter;
  onStatusChange: (s: PlanStatusFilter) => void;
  counts: { all: number; active: number; done: number };
}

/**
 * 学习计划库实时搜索与状态筛选条：支持关键词检索计划与子任务，以及全部/进行中/已完成快速切换。
 */
export function PlanSearchBar({
  query,
  onQueryChange,
  status,
  onStatusChange,
  counts,
}: PlanSearchBarProps) {
  const tabs: Array<{ key: PlanStatusFilter; label: string; count: number }> = [
    { key: "all", label: "全部", count: counts.all },
    { key: "active", label: "进行中", count: counts.active },
    { key: "done", label: "已完成", count: counts.done },
  ];

  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div className="w-full sm:max-w-[280px]">
        <SearchField
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="搜索计划、标签或子任务…"
          aria-label="搜索学习计划"
          icon={<Search size={14} strokeWidth={2} aria-hidden="true" />}
          trailing={
            query ? (
              <button
                type="button"
                onClick={() => onQueryChange("")}
                aria-label="清空搜索"
                className="text-text-3 transition-colors hover:text-ink"
              >
                <X size={14} strokeWidth={2} aria-hidden="true" />
              </button>
            ) : null
          }
        />
      </div>

      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="按状态筛选计划">
        {tabs.map((tab) => (
          <Chip
            key={tab.key}
            selected={status === tab.key}
            onClick={() => onStatusChange(tab.key)}
            className="px-3 py-1 text-body-sm"
          >
            {tab.label} {tab.count}
          </Chip>
        ))}
      </div>
    </div>
  );
}
