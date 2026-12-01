import { expect, test } from "bun:test";
import { parseResources } from "./subtask-resource-view";

test("资源复检保留检查时间和状态证据，并为失效链接停用原入口", () => {
  const [resource] = parseResources(JSON.stringify([{
    title: "学习资料", url: "https://example.test/course", url_status: "not_found",
    content_status: "unknown", status_evidence: "资源页面返回未找到或已移除。",
    last_checked_at: "2026-12-02T00:00:00.000Z",
  }]));
  expect(resource).toMatchObject({
    dead: true, clickable: false, lastCheckedAt: "2026-12-02T00:00:00.000Z",
    contentStatus: "unknown", statusEvidence: "资源页面返回未找到或已移除。",
  });
});
