import { expect, test } from "bun:test";
import { validateResources } from "@/lib/resource-validator";
import type { SearchIntent } from "@/lib/tavily";
import { courses, catalogEntry, sources } from "./course-catalog";
import { courseCandidate, matchCourses, withCourses } from "./course-search";
import { libraryStatus, libraryUrl, planningResources, verifiedForLibrary } from "./library-candidates";
import { basePriority, personalPriority } from "./resource-priority";

const intent = (query: string): SearchIntent => ({
  query, purpose: "自学", suitable_for: "beginner", resource_type: "course", learning_phase: "input",
});

test("目录入口唯一，来源和正文证据可追溯，语言、水平和主题用于召回", () => {
  expect(new Set(courses.map((entry) => entry.url)).size).toBe(courses.length);
  for (const entry of courses) {
    expect(libraryUrl(entry.url)).toBe(entry.url);
    expect(catalogEntry(entry.url)).toBe(entry);
    expect(entry.refs.length).toBeGreaterThan(0);
    expect(new Set(entry.refs).size).toBe(entry.refs.length);
    expect(entry.refs.every((ref) => !!sources[ref])).toBe(true);
    expect(new Set(entry.markers).size).toBeGreaterThanOrEqual(2);
  }
  expect(matchCourses([intent("GitHub")], "beginner")).toEqual([]);
  expect(matchCourses([intent("Git 中文")], "beginner")[0].title).toContain("中文译版");
  expect(matchCourses([intent("Git 英文")], "beginner")[0].title).toContain("MIT");
  const topic = [intent("线性代数")];
  const [linear] = matchCourses(topic, "beginner");
  expect(withCourses([linear], topic, "beginner")).toHaveLength(1);
  expect(matchCourses([intent("Git Python 线性代数")], "beginner")).toHaveLength(3);
});

test("课程入口须有完整自学证据，HTTP 200、部分匹配或关闭提示均不够", async () => {
  const seed = courses.find((e) => e.title.includes("18.06SC"))!;
  const text = seed.markers.join(" ");
  for (const body of ["", "Linear Algebra", "课程已关闭 " + text, "课程已结课 " + text, text]) {
    const [item] = await validateResources([courseCandidate(seed)], async () => new Response(body));
    expect(verifiedForLibrary(item)).toBe(body === text);
    if (body === text) expect(libraryStatus(item)).toBe("material");
  }
  const [tagged] = await validateResources([{ ...courseCandidate(courses[0]), url: courses[0].url + "?utm_source=feed" }],
    async () => new Response("普通页面"));
  expect(verifiedForLibrary(tagged)).toBeFalse();
  const [expired] = await validateResources([courseCandidate(courses[0])],
    async () => new Response("结课日期 2019年1月1日 " + courses[0].markers.join(" ")));
  expect(libraryStatus(expired)).toBe("ended");
});

test("正文流迟迟不结束时中止，不能用未读完的前缀确认课程可用", async () => {
  const seed = courses[0];
  const [row] = await validateResources([courseCandidate(seed)], async () => {
    const stream = new ReadableStream({
      start(controller) { controller.enqueue(new TextEncoder().encode(seed.markers.join(" "))); },
      pull() { return new Promise<void>(() => {}); },
    });
    return new Response(stream);
  });
  expect(row.url_status).toBe("timeout");
  expect(verifiedForLibrary(row)).toBeFalse();
}, 11000);

test("按个人评价调整同一批可用候选，暂停、失效优先于等级，清除后还原", async () => {
  const a = courses.find((entry) => entry.refs.length > 1)!;
  const b = courses.find((entry) => entry.refs.length === 1)!;
  const other = "https://example.org/notes";
  expect(basePriority(other, 8)).toBe("B");
  expect(basePriority(other, 3)).toBe("C");
  expect(personalPriority("A", "helpful", false)).toBeNull();
  expect(personalPriority("A", "ended", true)).toBeNull();
  expect(personalPriority("C", "too_hard", true)).toBe("C");
  expect(personalPriority("C", "helpful", true)).toBe("B");
  const items = await validateResources([courseCandidate(a), courseCandidate(b)],
    async (url) => new Response(catalogEntry(String(url))!.markers.join(" ")));
  const adjusted = planningResources(items, [], new Set(), new Map([[a.url, "too_hard"], [b.url, "helpful"]]));
  expect(adjusted.map((r) => [r.url, r.recommendation_tier])).toEqual([[b.url, "A"], [a.url, "B"]]);
  expect(planningResources(items, [], new Set(), new Map([[a.url, "outdated"]])).map((r) => r.url)).toEqual([b.url]);
  expect(planningResources(items, []).map((r) => r.url)).toEqual([a.url, b.url]);
});
