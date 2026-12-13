import { expect, test } from "bun:test";
import { RESOURCE_VERIFICATION_VERSION } from "@/lib/resource-enrollment";
import { resourceAvailability } from "./resource-availability";

const url = "https://www.icourse163.org/course/NEU-123";
const base = { url, url_status: "ok" as const, content_status: "available" as const,
  verification_version: RESOURCE_VERIFICATION_VERSION, last_checked_at: new Date().toISOString() };

test("明确结课优先于其他标记，旧记录保留警示", () => {
  expect(resourceAvailability({ ...base, content_status: "ended", status_evidence: "当前开课已结束" }))
    .toMatchObject({ ended: true, open: false, usable: false, label: "课程已结课" });
  expect(resourceAvailability({ ...base, content_status: "ended", verification_version: undefined }))
    .toMatchObject({ ended: true, usable: false, label: "课程已结课" });
});

test("只有本轮验证的正向开课证据才能确认开放", () => {
  expect(resourceAvailability({ ...base, last_checked_at: undefined }).usable).toBe(false);
  expect(resourceAvailability({ ...base, last_checked_at: "2018-01-01T00:00:00Z" }))
    .toMatchObject({ open: false, usable: false, label: "课程待复检" });
  expect(resourceAvailability(base)).toMatchObject({ open: true, usable: true, label: "确认开放" });
  expect(resourceAvailability({ ...base, verification_version: undefined })).toMatchObject({ open: false, usable: false });
  expect(resourceAvailability({ ...base, url_status: "timeout", content_status: "ended" })).toMatchObject({ ended: false, usable: false });
});

test("普通文章和视频不套用课程开放结论", () => {
  for (const articleUrl of [url.replace("/course/", "/article/"), "https://example.com/blog/course/1"]) {
    expect(resourceAvailability({ ...base, url: articleUrl })).toMatchObject({ course: false, open: false, usable: true, label: "链接可达" });
  }
  expect(resourceAvailability({ ...base, url: "https://www.bilibili.com/video/BV1" })).toMatchObject({ course: false, open: false });
});

test("不可安全打开的 URL 判为失效，搜索入口保持原文", () => {
  expect(resourceAvailability({ ...base, url: "javascript:alert(1)" })).toMatchObject({ dead: true, usable: false });
  expect(resourceAvailability({ searchQuery: "英语语言学概论", trust_level: "search_only" } as never))
    .toMatchObject({ searchOnly: true, usable: false, label: "搜索入口" });
});
