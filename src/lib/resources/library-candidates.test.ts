import { expect, test } from "bun:test";
import { validateResources, type ValidatedResource } from "@/lib/resource-validator";
import { libraryCandidates, libraryUrl, planningResources } from "./library-candidates";

const base: ValidatedResource = {
  type: "link", title: "数组入门", trust_level: "verified", url: "https://example.org/doc?id=2",
  url_status: "ok", http_status: 200, verification_version: 1,
};

test("验证后的链接按有效参数区分，同批忽略推广标记和重复结果", () => {
  const rows = libraryCandidates([base, { ...base, url: base.url + "&utm_source=site" },
    { ...base, url: "https://example.org/doc?id=3" }]);
  expect(rows.valid.map((row) => row.url)).toEqual([base.url!, "https://example.org/doc?id=3"]);
  for (const url of ["https://a:b@example.org/doc", "https://example.org/?token=abc",
    "https://example.org/?X-Amz-Signature=abc", "http://localhost/doc", "file:///tmp/data"]) {
    expect(libraryUrl(url)).toBeNull();
  }
});

test("只收录当前规则验证通过的可达资料与确认开放的课程", async () => {
  const urls = ["https://www.icourse163.org/course/active", "https://www.icourse163.org/course/end",
    "https://www.icourse163.org/course/unclear", "https://example.org/dead", "https://example.org/doc"];
  const pages = ["正在开课", "当前开课已结束", "暂无信息", "<title>404</title>", "学习资料"];
  const checked = await validateResources(urls.map((url) => ({
    title: "学习资料", type: "link", trust_level: "verified", url,
  })), async (url) => new Response(pages[urls.indexOf(String(url))]));
  const { valid } = libraryCandidates([...checked, { ...base, verification_version: undefined },
    { ...base, trust_level: "search_only" }, { ...base, url_status: "login_required" },
    { ...base, http_status: 404 }, { ...base, url_status: "timeout" },
    { ...base, resolved_url: "https://example.org/?session=private", url_status: "redirect" }]);
  expect(valid.map((r) => r.url)).toEqual([urls[0], urls[4]]);
  expect(planningResources(checked, []).map((r) => r.url)).toEqual([urls[0], urls[4]]);
});

test("课程全部过期时仅返回不含原网址的搜索入口，用户标记的过时链接也不会重推", () => {
  const intent = { query: "英语语言学概论", purpose: "查找课程", resource_type: "course",
    learning_phase: "input", suitable_for: "all" } as const;
  const items = [base, { ...base, url: "https://www.icourse163.org/course/NEU-123", content_status: "ended" as const }];
  const result = planningResources(items, [intent], new Set([base.url!]));
  expect(result).toMatchObject([{ trust_level: "search_only", searchQuery: intent.query }]);
  expect(result[0]).not.toHaveProperty("url");
});
