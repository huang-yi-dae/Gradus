import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";

import { AiTrustTag } from "./ai-trust-tag";
import type { Resource } from "./use-analysis-panel";

function res(patch: Record<string, unknown>): Resource {
  return {
    type: "course",
    title: "英语语言学概论",
    url: "https://www.icourse163.org/course/NEU-123",
    trust_level: "verified",
    url_status: "ok",
    verification_version: 1,
    ...patch,
  } as Resource;
}

/** FB-05：链接活着但课已结课时，不能再标「已校验」 */
test("文章中的课程词不会被当成课程状态", () => {
  const markup = renderToStaticMarkup(
    <AiTrustTag res={res({ url: "https://www.icourse163.org/article/1", url_status: "ok", content_status: "available" })} />,
  );
  expect(markup).toContain("链接可达");
  expect(markup).not.toContain("确认开放");
});

test("内容已结束的资源不再显示「已校验」", () => {
  const markup = renderToStaticMarkup(
    <AiTrustTag res={res({ content_status: "ended", status_evidence: "当前开课已结束" })} />,
  );
  expect(markup).toContain("课程已结课");
  expect(markup).not.toContain("已校验");
  expect(markup).toContain("当前开课已结束");
});

test("内容已关闭的资源同样降级", () => {
  const markup = renderToStaticMarkup(
    <AiTrustTag res={res({ content_status: "closed" })} />,
  );
  expect(markup).toContain("课程已关闭");
});

test("链接失效优先显示「链接失效」", () => {
  const markup = renderToStaticMarkup(
    <AiTrustTag res={res({ url_status: "not_found", content_status: "ended" })} />,
  );
  expect(markup).toContain("链接失效");
  expect(markup).not.toContain("已结束 · 不可学");
});

test("链接可达但状态未知的课程不标确认开放", () => {
  const markup = renderToStaticMarkup(
    <AiTrustTag res={res({ url: "https://www.icourse163.org/course/1", url_status: "ok", content_status: "unknown" })} />,
  );
  expect(markup).toContain("课程开放状态无法确认");
  expect(markup).not.toContain("确认开放");
});

test("旧课程的可用标记降级为无法确认", () => {
  const markup = renderToStaticMarkup(
    <AiTrustTag res={res({ url: "https://www.icourse163.org/course/NEU-123", url_status: "ok", content_status: "available", verification_version: undefined })} />,
  );
  expect(markup).toContain("课程开放状态无法确认");
  expect(markup).not.toContain("已校验");
});
