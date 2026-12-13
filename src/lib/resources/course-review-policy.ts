import { z } from "zod";
import { catalogEntry } from "./course-catalog";

// 仅接受平台公开课程路径，拒绝个人空间、邀请码、参数、片段和非官方子域名。
export const publicCoursePattern = /^https:\/\/(www\.)?(icourse163\.org\/course\/[A-Za-z0-9_]+-[0-9]+|xuetangx\.com\/course\/[a-zA-Z0-9_-]+|coursera\.org\/learn\/[a-z0-9-]+|edx\.org\/learn\/[a-z0-9-]+\/[a-z0-9-]+)\/?$/;

export function publicCourseUrl(url: string) {
  return url.length <= 300 && publicCoursePattern.test(url) && !catalogEntry(url);
}

const name = z.string().trim().min(2).max(100).regex(/^[^<>\r\n]+$/).refine((s) => !s.includes("://"));
const details = z.object({
  title: name,
  tags: z.array(name.max(32)).min(1).max(8),
  level: z.enum(["beginner", "intermediate"]),
  language: z.enum(["zh", "en"]),
}).strict();
const url = z.string().refine(publicCourseUrl);
export const reviewSchema = z.discriminatedUnion("action", [
  z.object({ url, action: z.literal("approve"), details }).strict(),
  z.object({ url, action: z.enum(["reject", "withdraw", "reopen"]) }).strict(),
]);

export type CourseDetails = z.infer<typeof details>;
export type ReviewAction = z.infer<typeof reviewSchema>;
export type ReviewRow = { url: string; decision: "pending" | "approved" | "rejected"; details: CourseDetails | null };
