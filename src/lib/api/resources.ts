import { apiFetch } from "@/lib/api/result";
import type { ResourceRating } from "@/lib/resources/resource-rating";
import type { Priority } from "@/lib/resources/resource-priority";
import type { Course } from "@/lib/resources/course-catalog";

export interface LibraryPage {
  items: Array<{
    url: string; title: string; platform: string; kind: string; hits: number;
    firstVerifiedAt: string; lastVerifiedAt: string; checkedAt: string; usable: boolean;
    rating: ResourceRating | null; checkStatus: string | null; baseTier: Priority;
  }>;
  hasMore: boolean;
}

export function fetchLibrary(query: string, page: number, signal: AbortSignal) {
  const params = new URLSearchParams({ q: query, offset: String(page * 30) });
  return apiFetch<LibraryPage>(`/api/resources/library?${params}`, { cache: "no-store", signal });
}

export function fetchPublishedCourses(signal: AbortSignal) {
  return apiFetch<Course[]>("/api/resources/library?catalog=1", { cache: "no-store", signal });
}

export function addCourse(url: string) {
  return apiFetch<{ saved: boolean }>("/api/resources/library", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "addCourse", url }),
  });
}

export function submitResourceRating(url: string, rating: ResourceRating | null) {
  return apiFetch<{ rating: ResourceRating | null }>("/api/resources/library", {
    method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url, rating }),
  });
}

export function recheckResource(url: string) {
  return apiFetch<Pick<LibraryPage["items"][number], "usable" | "checkedAt" | "checkStatus">>("/api/resources/library", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url }),
  });
}

/** 资源站内预览结果（FB-08） */
export interface ResourcePreview {
  ok: boolean;
  title?: string;
  summary?: string;
  tags?: string[];
  urlType?: string;
  error?: string;
}

/**
 * 抓取资源页面摘要用于站内预览。
 * 失败不抛异常 —— 预览是锦上添花，失败就退回到「打开原链接」。
 */
export async function fetchResourcePreview(url: string): Promise<ResourcePreview> {
  const res = await apiFetch<ResourcePreview>("/api/resources/preview", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url }),
  });
  if (!res.ok) return { ok: false, error: res.message };
  return res.data;
}
