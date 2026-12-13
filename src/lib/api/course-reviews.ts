import { apiFetch } from "@/lib/api/result";
import type { ReviewAction, ReviewRow } from "@/lib/resources/course-review-policy";

export function loadCourseReviews(signal: AbortSignal) {
  return apiFetch<ReviewRow[]>("/api/admin/courses", { cache: "no-store", signal });
}

export function submitCourseReview(input: ReviewAction) {
  return apiFetch<{ ok: true }>("/api/admin/courses", {
    method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input),
  });
}
