import { isCoursePage, RESOURCE_VERIFICATION_VERSION } from "@/lib/resource-enrollment";
import type { ResourceValidation } from "@/lib/resource-validator";
import { catalogEntry } from "./course-catalog";

type ResourceFields = Partial<ResourceValidation> & { url?: string | null; searchQuery?: string | null };

function safeExternalUrl(url?: string | null): string | null {
  if (!url || typeof url !== "string") return null;
  try {
    return ["http:", "https:"].includes(new URL(url).protocol) ? url : null;
  } catch {
    return null;
  }
}

export function verificationExpired(checkedAt?: string) {
  return !checkedAt || !(Date.parse(checkedAt) > Date.now() - 7 * 86_400_000);
}

export function resourceAvailability(resource: ResourceFields) {
  const original = safeExternalUrl(resource.url);
  const current = resource.verification_version === RESOURCE_VERIFICATION_VERSION;
  const reachable = Boolean(original && (resource.url_status === "ok" || resource.url_status === "redirect")
    && (current || resource.content_status === "ended" || resource.content_status === "closed"));
  const url = (reachable ? safeExternalUrl(resource.resolved_url) : null) ?? original;
  const seed = catalogEntry(original) ?? catalogEntry(url);
  const course = !!seed || Boolean(url && isCoursePage(url));
  const dead = resource.url_status === "not_found" || resource.http_status === 404 || resource.http_status === 410
    || (Boolean(resource.url) && !original);
  const blocked = resource.url_status === "login_required";
  const searchOnly = !resource.url && Boolean(resource.searchQuery);
  const status = resource.content_status;
  // 保留旧课程的明确结课警示。旧版的正向结论需要复检后才能显示。
  const ended = course && !dead && reachable && (status === "ended" || status === "closed");
  const stale = current && status === "available" && verificationExpired(resource.last_checked_at);
  const open = course && !dead && reachable && !stale && status === "available" && (!seed || !!resource.study_material);
  const label = dead ? "链接失效"
    : ended ? (status === "closed" ? "课程已关闭" : "课程已结课")
      : open ? (seed ? "公开资料可学" : "确认开放")
        : course && stale ? "课程待复检"
        : seed ? "公开资料待核验"
        : course ? (reachable ? "链接可达 · 课程开放状态无法确认" : "课程开放状态无法确认")
          : reachable ? "链接可达"
            : searchOnly ? "搜索入口"
              : blocked ? "访问受限" : "链接状态无法确认";
  return { url, course, dead, ended, reachable, open, usable: !dead && (course ? open : reachable), searchOnly, blocked, label };
}
