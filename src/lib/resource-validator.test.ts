import { expect, test } from "bun:test";
import { validateResources } from "./resource-validator";
import type { TrustableResource } from "./tavily";

function fixture(url: string): TrustableResource[] {
  return [{ title: "英语语言学概论", type: "course", url, trust_level: "verified" }];
}
function response(status: number, body: string, finalUrl: string, type = "text/html") {
  const result = new Response(body, { status, headers: { "content-type": type } });
  Object.defineProperty(result, "url", { value: finalUrl });
  return result;
}
const fetchPage = async () => response(200, "正常内容", "https://www.icourse163.org/course/NEU-123");

test("跟随后的有效课程链接保留目标，首页跳转不算可达", async () => {
  const resources = await validateResources(fixture("https://www.icourse163.org/course/old"), async () =>
    response(200, "正常内容", "https://www.icourse163.org/course/NEU-123"));
  expect(resources[0]).toMatchObject({ url_status: "redirect", resolved_url: "https://www.icourse163.org/course/NEU-123", verification_version: 1 });
  const home = await validateResources(fixture("https://www.icourse163.org/course/old"), async () =>
    response(200, "正常内容", "https://www.icourse163.org/"));
  expect(home[0]).toMatchObject({ url_status: "unchecked", content_status: "unknown" });
  expect(home[0].resolved_url).toBeUndefined();
});

test("可访问课程页明确结课时不沿用检索来源的 VERIFIED 语义", async () => {
  const resources = await validateResources(fixture("https://www.icourse163.org/course/NEU-123"), async () =>
    response(200, "<h1>英语语言学概论</h1><p>当前开课已结束</p><p>老师已关闭该学期，无法查看</p>", "https://www.icourse163.org/course/NEU-123"));
  expect(resources[0]).toMatchObject({ url_status: "ok", content_status: "ended" });
  expect(resources[0].status_evidence).toContain("当前开课已结束");
});

test("HTTP 200 的课程已结束页面与 404 软错误都能正确分类", async () => {
  const ended = await validateResources(fixture("https://www.icourse163.org/course/NEU-123"), async () =>
    response(200, "<title>NEU</title><p>当前开课已结束</p>", "https://www.icourse163.org/course/NEU-123"));
  expect(ended[0].content_status).toBe("ended");
  const missing = await validateResources(fixture("https://www.icourse163.org/course/NEU-123"), async () =>
    response(200, "<title>404 - 页面不存在</title>", "https://www.icourse163.org/course/NEU-123"));
  expect(missing[0].url_status).toBe("not_found");
});

test("服务错误、超时和正文不可读都只产生未知状态", async () => {
  for (const status of [429, 503]) {
    const [resource] = await validateResources(fixture("https://www.icourse163.org/course/NEU-123"), async () =>
      response(status, "请稍后重试", "https://www.icourse163.org/course/NEU-123"));
    expect(resource).toMatchObject({ url_status: "timeout", content_status: "unknown" });
  }
  const [timeout] = await validateResources(fixture("https://www.icourse163.org/course/NEU-123"), async () => {
    throw new DOMException("timeout", "TimeoutError");
  });
  expect(timeout).toMatchObject({ url_status: "timeout", content_status: "unknown" });
});

test("已过期课程记录被重新验证时不残留旧的开放和跳转字段", async () => {
  const resources: TrustableResource[] = [{ ...fixture("https://www.icourse163.org/course/NEU-123")[0],
    url_status: "ok", resolved_url: "https://www.icourse163.org/course/old", content_status: "available", status_evidence: "正在开课" }];
  await validateResources(resources, async () => { throw new Error("offline"); });
  expect(resources[0]).toMatchObject({ url_status: "timeout", content_status: "unknown" });
  expect(resources[0].resolved_url).toBeUndefined();
  expect(resources[0].status_evidence).toBeUndefined();
});

test("非正文资源不当作课程，错误正文不覆盖成功的链接判定", async () => {
  const [binary] = await validateResources(fixture("https://www.icourse163.org/course/NEU-123"), async () =>
    response(200, "PDF", "https://www.icourse163.org/course/NEU-123", "application/pdf"));
  expect(binary).toMatchObject({ url_status: "ok", content_status: "unknown" });
  const broken = new Response(null);
  Object.defineProperty(broken, "url", { value: "https://www.icourse163.org/course/NEU-123" });
  Object.defineProperty(broken, "body", { value: { getReader: () => { throw new Error("unreadable"); } } });
  const [resource] = await validateResources(fixture("https://www.icourse163.org/course/NEU-123"), async () => broken);
  expect(resource).toMatchObject({ url_status: "ok", content_status: "unknown" });
  expect(await validateResources([{ title: "搜索", type: "search", trust_level: "search_only" }], fetchPage))
    .toMatchObject([{ url_status: "unchecked", content_status: "unknown" }]);
});
