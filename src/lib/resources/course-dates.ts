// 只认课程页中带明确标签的截止日。版权年份、发布日期和历史学期都不能证明当前课程已结束。
const datePart = String.raw`(20\d{2})[-./年](\d{1,2})[-./月](\d{1,2})日?`;
const endLabel = new RegExp(`(?:结课时间|结课日期|课程结束时间|本期结束时间|开课时间[:：]?${datePart}(?:至|到|[-~—–～]+))[:：]?${datePart}`, "g");

export function pastCourseEnd(text: string, now = Date.now()) {
  const compact = text.replace(/\s+/g, "");
  const matches = [...compact.matchAll(endLabel)].filter((m) =>
    !/(?:往期|上期|历史|上学期|上次)(?:课程)?[:：]?$/.test(compact.slice(Math.max(0, m.index - 9), m.index)));
  if (matches.length !== 1) return;
  const [year, month, day] = matches[0].slice(-3).map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return;
  // 以北京时间结课当天结束为界，避免当日课程被提前剔除。
  if (now >= date.getTime() + 16 * 3600_000) return matches[0][0];
}
