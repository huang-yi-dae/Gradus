import { catalogEntry } from "./course-catalog";
import { excludesRecommendation, type ResourceRating } from "./resource-rating";

export type Priority = "A" | "B" | "C";
export const priorityLabels = { A: "优先推荐", B: "推荐", C: "补充参考" } as const;

export function basePriority(url: string, authority: number, reviewed = false): Priority {
  const seed = catalogEntry(url);
  if (seed && seed.refs.length >= 2) return "A";
  return reviewed || seed || authority >= 8 ? "B" : "C";
}

export function personalPriority(base: Priority, rating: ResourceRating | null, usable: boolean): Priority | null {
  if (!usable || excludesRecommendation(rating)) return null;
  if (rating === "helpful") return base === "C" ? "B" : "A";
  if (rating === "too_hard") return base === "A" ? "B" : "C";
  return base;
}
