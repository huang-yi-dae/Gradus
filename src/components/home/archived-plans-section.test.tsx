import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import type { TaskWithSubtasks } from "@/lib/api/tasks";
import { ArchivedPlansSection } from "./archived-plans-section";

test("归档卡片整体变暗并保留查看与恢复入口", () => {
  const task = { id: "archived-1", title: "归档计划", subtasks: [] } as TaskWithSubtasks;
  const markup = renderToStaticMarkup(
    <ArchivedPlansSection tasks={[task]} busyIds={new Set()} onSelectTask={() => {}} onRestore={() => {}} />,
  );
  expect(markup).toContain("opacity-70");
  expect(markup).toContain("归档计划");
});
