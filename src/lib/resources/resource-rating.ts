export const ratingLabels = {
  helpful: "有帮助",
  too_hard: "太难了",
  outdated: "内容过时",
  ended: "课程已结束",
} as const;

export type ResourceRating = keyof typeof ratingLabels;

export function isResourceRating(value: unknown): value is ResourceRating {
  return typeof value === "string" && Object.hasOwn(ratingLabels, value);
}

export function excludesRecommendation(rating: ResourceRating | null) {
  return rating === "outdated" || rating === "ended";
}
