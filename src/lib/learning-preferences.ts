import { learningMethod, methodLabels, type LearningMethod, type Experience } from "./learning-method";
import type { TimeFeedback } from "./time-feedback";

export type LearningSample = {
  method: LearningMethod | null;
  completedAt: Date | null;
  due: Date | null;
  experience: Experience | null;
  timeFeedback: TimeFeedback | null;
};

const dayMs = 86400000;
function day(date: Date) {
  return Math.floor((date.getTime() + 8 * 3600000) / dayMs);
}

export function learningSummary(samples: LearningSample[], now = new Date()) {
  const today = day(now);
  const days = new Map<number, number>();
  let unclassified = 0;
  const pace = { faster: 0, slower: 0, as_expected: 0 };
  const methods = (Object.keys(methodLabels) as LearningMethod[]).map((method) => ({
    method, completed: 0, due: 0, finishedDue: 0, liked: 0, neutral: 0, disliked: 0,
  }));
  for (const row of samples) {
    const method = learningMethod(row.method);
    const counts = method ? methods.find((m) => m.method === method) : undefined;
    // 只比较已到期的同一批步骤，未到期和重排后被替换的任务不充当失败样本。
    if (counts && row.due && day(row.due) < today && day(row.due) >= today - 90) {
      counts.due++;
      if (row.completedAt && row.completedAt <= now) counts.finishedDue++;
    }
    if (!row.completedAt || row.completedAt > now || day(row.completedAt) <= today - 90) continue;
    const date = day(row.completedAt);
    if (!Number.isFinite(date)) continue;
    days.set(date, (days.get(date) ?? 0) + 1);
    if (row.timeFeedback) pace[row.timeFeedback]++;
    if (!counts) {
      unclassified++;
      continue;
    }
    counts.completed++;
    if (row.experience) counts[row.experience]++;
  }
  const daily = [...days.values()].sort((a, b) => a - b);
  const middle = Math.floor(daily.length / 2);
  const median = daily.length ? (daily[middle] + daily[Math.floor((daily.length - 1) / 2)]) / 2 : null;
  return { pace, activeDays: days.size, median, methods, unclassified };
}

export function learningHints(summary: ReturnType<typeof learningSummary>) {
  const hints: string[] = [];
  const { pace, activeDays, median, methods } = summary;
  const votes = pace.faster + pace.slower + pace.as_expected;
  if (votes >= 5 && pace.slower / votes >= 0.6) hints.push("实际用时经常比预计长，建议缩小单步任务并留出缓冲。");
  if (votes >= 5 && pace.faster / votes >= 0.6) hints.push("实际用时经常比预计短，可提供选做练习。");
  if (activeDays >= 5) hints.push(`有打卡的日子里，每日完成步数中位数为 ${median}，可参考这一节奏。`);
  const comparable = methods.filter((m) => m.due >= 5);
  for (const m of methods) {
    const name = methodLabels[m.method];
    const ratings = m.liked + m.neutral + m.disliked;
    if (ratings >= 3 && m.liked / ratings >= 2 / 3) hints.push(`多次表示喜欢${name}，适合时优先安排。`);
    else if (ratings >= 3 && m.disliked / ratings >= 2 / 3) hints.push(`多次表示不喜欢${name}，可尝试替代方式。`);
    else if (!ratings && m.due >= 5 && m.finishedDue / m.due >= 0.8 &&
      comparable.some((other) => 5 * (m.finishedDue * other.due - other.finishedDue * m.due) >= m.due * other.due)) {
      hints.push(`${name}的到期步骤完成率较高，条件相同时可尝试，尚未确认喜欢。`);
    }
  }
  return hints;
}
