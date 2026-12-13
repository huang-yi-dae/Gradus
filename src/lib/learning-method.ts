export const methodLabels = {
  video: "看视频",
  reading: "阅读资料",
  worked_example: "模仿范例",
  guided_practice: "跟着教程练习",
  independent_practice: "独立练习",
  project: "做项目",
  review: "复习",
} as const;

export const experienceLabels = { liked: "很喜欢", neutral: "一般", disliked: "不喜欢" } as const;
export type LearningMethod = keyof typeof methodLabels;
export type Experience = keyof typeof experienceLabels;

export function learningMethod(value: unknown): LearningMethod | null {
  return typeof value === "string" && Object.hasOwn(methodLabels, value) ? value as LearningMethod : null;
}

export function isExperience(value: unknown): value is Experience {
  return typeof value === "string" && Object.hasOwn(experienceLabels, value);
}
