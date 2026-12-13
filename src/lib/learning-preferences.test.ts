import { expect, test } from "bun:test";
import { learningHints, learningSummary, type LearningSample } from "./learning-preferences";

const now = new Date("2026-12-13T08:00:00Z");
const ago = (days: number) => new Date(+now - days * 86400000);
function samples(total: number, finished: number, patch: Partial<LearningSample> = {}): LearningSample[] {
  return Array.from({ length: total }, (_, i) => ({
    method: "video", due: ago(1), completedAt: i < finished ? ago(i) : null,
    timeFeedback: null, experience: null, ...patch,
  }));
}
const hints = (rows: LearningSample[]) => learningHints(learningSummary(rows, now)).join(" ");

test("次数多不等于喜欢，已到期样本可比才给出弱建议", () => {
  const reading = samples(10, 6, { method: "reading" });
  expect(hints(reading)).not.toContain("阅读");
  const mixed = hints([...reading, ...samples(5, 4)]);
  expect(mixed).toContain("看视频的到期步骤完成率较高");
  expect(mixed).not.toContain("阅读");
  expect(hints([...reading, ...samples(4, 4)])).not.toContain("看视频");
  expect(hints([...reading, ...samples(6, 6, { due: now })])).not.toContain("看视频");
});

test("体验优先于完成率，没有充分证据就不判断偏好", () => {
  const data = [...samples(5, 1, { method: "reading" }), ...samples(5, 5, { experience: "disliked" })];
  expect(hints(data)).toContain("不喜欢看视频");
  expect(hints(data)).not.toContain("完成率");
  expect(hints(samples(3, 3, { experience: "neutral" }))).toBe("");
  expect(hints(samples(2, 2, { experience: "liked" }))).toBe("");
  expect(hints(samples(3, 3, { experience: "liked", method: null }))).toBe("");
  expect(learningSummary(samples(3, 3, { method: null }), now)).toMatchObject({ activeDays: 3, unclassified: 3 });
  expect(hints(samples(3, 3, { experience: "liked" }))).toContain("喜欢看视频");
});

test("按北京时间统计活跃日与反馈，忽略窗口外数据和异常时间", () => {
  const rows = [...samples(3, 3, { timeFeedback: "slower" }), ...samples(2, 2, { timeFeedback: "faster" }),
    ...samples(2, 2, { completedAt: ago(3) }), ...samples(1, 1, { completedAt: ago(89) }),
    ...samples(4, 4, { completedAt: ago(90), experience: "liked" }),
    ...samples(2, 2, { completedAt: ago(-1) })];
  expect(learningSummary(rows, now)).toMatchObject({ activeDays: 5, median: 2, pace: { slower: 3, faster: 2 } });
  expect(hints(rows)).toContain("留出缓冲");
  expect(hints(rows)).not.toContain("喜欢");
  expect(learningSummary([...samples(1, 1), ...samples(1, 1, { completedAt: new Date("2026-12-12T16:00:00Z") })], now).activeDays).toBe(1);
});
