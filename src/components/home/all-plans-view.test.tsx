import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";

import type { TaskWithSubtasks } from "@/lib/api/tasks";
import { AllPlansView } from "./all-plans-view";

const noop = () => {};

function archivedTask(id: string, title: string, tags: string[]): TaskWithSubtasks {
  return {
    id,
    title,
    tags: JSON.stringify(tags),
    subtasks: [],
  } as TaskWithSubtasks;
}

test("标签筛选同时作用于归档计划，归档区不能绕过当前筛选", () => {
  const markup = renderToStaticMarkup(
    <AllPlansView
      tasks={[]}
      fetching={false}
      selectedTag="编程"
      onClearTag={noop}
      onSelectTask={noop}
      onViewPlan={noop}
      onNewPlan={noop}
      archivedTasks={[
        archivedTask("archived-1", "匹配的归档计划", ["编程"]),
        archivedTask("archived-2", "不匹配的归档计划", ["语言"]),
      ]}
    />,
  );

  expect(markup).toContain("匹配的归档计划");
  expect(markup).not.toContain("学习资源库");
  expect(markup).not.toContain("不匹配的归档计划");
});
