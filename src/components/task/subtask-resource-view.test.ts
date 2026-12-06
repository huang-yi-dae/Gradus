import { expect, test } from "bun:test";
import { parseResources } from "./subtask-resource-view";

test("旧记录不展示 VERIFIED，课程可达不等于确认开放", () => {
  const [resource] = parseResources(JSON.stringify([{
    title: "英语语言学概论", url: "https://www.icourse163.org/course/NEU-123",
    trust_level: "verified", url_status: "ok", content_status: "available",
  }]));
  expect(resource).toMatchObject({
    verified: false, clickable: false, course: true, contentStatus: "unknown",
    statusLabel: "课程开放状态无法确认",
  });
});

test("失效链接不复用旧 resolved_url 作为可打开目标", () => {
  const [resource] = parseResources(JSON.stringify([{
    title: "学习资料", url: "https://example.test/course",
    resolved_url: "https://elsewhere.test/new-course", url_status: "not_found",
  }]));
  expect(resource.url).toBe("https://example.test/course");
  expect(resource.clickable).toBe(false);
});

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
