import type { ValidatedResource } from "@/lib/resource-validator";

export type ResourceCheckStatus = "available" | "ended" | "closed" | "unknown";
export const RESOURCE_CHECK_DAY_MS = 86_400_000;

export function nextResourceCheckAt(status: ResourceCheckStatus, now: Date): Date {
  return new Date(now.getTime() + (status === "available" ? 7 : 1) * RESOURCE_CHECK_DAY_MS);
}

export function shouldAlertResourceTransition(previous: ResourceCheckStatus, current: ResourceCheckStatus): boolean {
  return previous !== "ended" && previous !== "closed" && (current === "ended" || current === "closed");
}

export function classifyResourceCheck(resource: ValidatedResource) {
  const missing = resource.url_status === "not_found" || resource.http_status === 404 || resource.http_status === 410;
  const reachable = resource.url_status === "ok" || resource.url_status === "redirect";
  const status: ResourceCheckStatus = reachable ? resource.content_status ?? "unknown" : "unknown";
  const evidence = missing ? "资源页面返回未找到或已移除。"
    : status === "ended" ? "平台页面出现结课提示。"
      : status === "closed" ? "平台页面出现关闭提示。"
        : null;
  return { status, missing, reachable, evidence };
}
