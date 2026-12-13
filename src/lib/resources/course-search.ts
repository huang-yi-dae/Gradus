import type { SearchIntent, TrustableResource } from "@/lib/tavily";
import { courses, type Course } from "./course-catalog";

function normalize(text: string) {
  return text.normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim();
}

function matches(text: string, tag: string) {
  const key = normalize(tag);
  if (/[\u3400-\u9fff]/.test(key)) return text.replaceAll(" ", "").includes(key.replaceAll(" ", ""));
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?:^|[^a-z0-9])${escaped}(?=$|[^a-z0-9])`).test(text);
}

export function courseCandidate(course: Course): TrustableResource {
  return {
    title: course.title, url: course.url, platform: new URL(course.url).hostname, type: "course",
    suitable_for: course.level, learning_phase: "input", trust_level: "verified",
    snippet: `${course.language === "zh" ? "中文" : "英文"}${course.refs.length ? "公开自学资料" : "平台课程"}，${course.level === "beginner" ? "入门" : "进阶"}。不含报名、学分或证书承诺。`,
  };
}

export function matchCourses(intents: SearchIntent[], level: string, reviewed: Course[] = []) {
  const queries = intents.slice(0, 6).map((item) => normalize(String(item?.query ?? "").slice(0, 240)));
  const english = queries.some((q) => /英文|英语授课|english/.test(q));
  return [...courses, ...reviewed].flatMap((entry) => {
    const tags = entry.tags.filter((tag) => queries.some((q) => matches(q, tag)));
    if (!tags.length) return [];
    const score = tags.length * 10 + Number(entry.level === level) * 3
      + Number(entry.language === (english ? "en" : "zh")) * 2 + Number(entry.refs.length > 1);
    return [{ entry, score }];
  }).sort((a, b) => b.score - a.score).slice(0, 3).map(({ entry }) => courseCandidate(entry));
}

export function withCourses(results: TrustableResource[], intents: SearchIntent[], level: string, reviewed: Course[] = []) {
  const seeds = matchCourses(intents, level, reviewed);
  const urls = new Set(seeds.map((seed) => seed.url));
  return [...seeds, ...results.filter((row) => !urls.has(row.url))];
}
