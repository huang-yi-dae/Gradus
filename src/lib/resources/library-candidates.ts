import { RESOURCE_VERIFICATION_VERSION } from "@/lib/resource-enrollment";
import type { ValidatedResource } from "@/lib/resource-validator";
import type { SearchIntent } from "@/lib/tavily";
import { isSafePublicUrl } from "@/lib/ssrf-guard";
import { resourceAvailability } from "./resource-availability";
import { basePriority, personalPriority } from "./resource-priority";
import { catalogEntry } from "./course-catalog";
import type { ResourceRating } from "./resource-rating";

export function libraryUrl(raw?: string): string | null {
  if (!raw || raw.length > 2000 || !isSafePublicUrl(raw)) return null;
  const url = new URL(raw);
  if (url.username || url.password) return null;
  // 只移除已知的推广标记，保留章节锚点、视频编号和课程学期等有效参数。
  for (const name of [...url.searchParams.keys()]) {
    if (/token|password|credential|signature|secret|session|^(?:key|api_key|auth|sig|code|jwt|ticket)$/i.test(name)) return null;
    if (/^(?:utm_.+|gclid|fbclid)$/i.test(name)) url.searchParams.delete(name);
  }
  return url.href.length <= 2000 ? url.href : null;
}

export function verifiedForLibrary(item: ValidatedResource) {
  // 去掉跟踪参数后若归到精选入口，仍需通过该入口的正文核验。
  const canonical = libraryUrl(item.url);
  if (!canonical || (catalogEntry(canonical) && (item.url !== canonical || !item.study_material))) return false;
  return item.trust_level === "verified" && item.verification_version === RESOURCE_VERIFICATION_VERSION
    && (item.http_status === 200 || item.http_status === 206)
    && (!item.resolved_url || !!libraryUrl(item.resolved_url))
    && item.content_status !== "ended" && item.content_status !== "closed"
    && resourceAvailability(item).usable;
}

export function libraryStatus(item: ValidatedResource) {
  const state = resourceAvailability(item);
  if (state.dead) return "missing";
  if (state.ended) return item.content_status === "closed" ? "closed" : "ended";
  return verifiedForLibrary(item) ? (item.study_material ? "material" : state.open ? "open" : "reachable") : "unknown";
}

export function libraryCandidates(items: ValidatedResource[]) {
  const valid = new Map<string, { url: string; title: string; platform: string; kind: string; checkStatus: string }>();
  const unavailable = new Map<string, string>();
  for (const item of items) {
    const url = libraryUrl(item.url);
    if (!url || item.trust_level !== "verified" || item.verification_version !== RESOURCE_VERIFICATION_VERSION) continue;
    if (!verifiedForLibrary(item)) {
      unavailable.set(url, libraryStatus(item));
      continue;
    }
    const title = item.title?.trim().slice(0, 512);
    if (title) valid.set(url, { url, title, platform: new URL(url).hostname, kind: item.type, checkStatus: libraryStatus(item) });
  }
  for (const url of valid.keys()) unavailable.delete(url);
  return { valid: [...valid.values()], unavailable };
}

// 模型的生成、修订和落库必须使用同一个过滤后的索引空间。
export function planningResources(items: ValidatedResource[], intents: SearchIntent[], excluded = new Set<string>(),
  ratings = new Map<string, ResourceRating>(), reviewed = new Set<string>()) {
  const allowed: ValidatedResource[] = [];
  const seen = new Set<string>();
  for (const item of items) {
    if (!item.url) {
      if (item.trust_level === "search_only" && item.searchQuery) allowed.push(item);
      continue;
    }
    const url = libraryUrl(item.url);
    if (!url || seen.has(url) || excluded.has(url) || !verifiedForLibrary(item)) continue;
    if (reviewed.has(url) && item.url_status !== "ok") continue;
    const tier = personalPriority(basePriority(url, item.authority_score ?? 0, reviewed.has(url)), ratings.get(url) ?? null, true);
    if (!tier) continue;
    seen.add(url);
    allowed.push({ ...item, recommendation_tier: tier });
  }
  allowed.sort((a, b) => (a.recommendation_tier ?? "Z").localeCompare(b.recommendation_tier ?? "Z"));
  if (allowed.length || !items.length) return allowed;
  return intents.slice(0, 6).filter((i) => typeof i?.query === "string" && i.query.trim())
    .map((i): ValidatedResource => ({
      type: "search", searchQuery: i.query, title: i.purpose || i.query, trust_level: "search_only",
      learning_phase: i.learning_phase, suitable_for: i.suitable_for,
    }));
}
