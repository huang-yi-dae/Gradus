export interface Milestone {
  title: string;
  startDay: number;
  durationDays: number;
  successCriteria: string;
}

export interface PlanningBrief {
  targetDate?: string;
  weeklyHours?: number;
  assumptions: string[];
  milestones: Milestone[];
  clarification?: { questions: string[]; answers?: Record<string, string> };
}

const DEFAULT_QUESTIONS = [
  "完成学习后，你希望能独立完成什么任务？",
  "你目前有哪些基础，每周可以投入多少时间？",
];

const ASSIGNMENT_QUESTIONS = [
  "分别要完成哪些作业？请写出各自的交付要求和已知的截止日期。",
  "目前每项做到哪一步、有哪些基础或材料？接下来每周能投入多少小时？",
];

const ONE_MONTH = /^\s*(?:我(?:想|要)?|想|要)?\s*(?:在\s*)?(?:一|1)\s*个\s*月(?:之?内)?\s*/;

export function hasAssignmentScopeGap(goal: string): boolean {
  const scope = goal.replace(ONE_MONTH, "").trim();
  return /^(?:我(?:想|要)?|想|要)?\s*(?:完成|做完|写完|交完|提交)\s*[\d一二两三四五六七八九十]+\s*(?:个|门|项|份)\s*(?:大)?作业[。！!？?\s]*$/.test(scope);
}

function oneMonthDeadline(today: string): string {
  const date = new Date(`${today}T00:00:00Z`);
  const day = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + 2, 0);
  date.setUTCDate(Math.min(day, date.getUTCDate()));
  return date.toISOString().slice(0, 10);
}

function isoDate(input: unknown): string | undefined {
  if (typeof input !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(input)) return undefined;
  const date = new Date(input + "T00:00:00Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === input ? input : undefined;
}

function boundedTextList(input: unknown, limit: number, maxLength: number): string[] {
  if (!Array.isArray(input)) return [];
  return [...new Set(input.flatMap((item) => typeof item === "string" && item.trim()
    ? [item.trim().slice(0, maxLength)] : []))].slice(0, limit);
}

export function needsClarification(goal: string, brief?: Partial<PlanningBrief>): boolean {
  if (Object.values(brief?.clarification?.answers ?? {}).some((answer) => answer.trim())) return false;
  const normalized = goal.trim().replace(/[。！!？?\s]+$/g, "");
  return hasAssignmentScopeGap(normalized) || !normalized || /^(?:我|我想|想)?(?:要)?(?:学习|学|入门|掌握)?\s*(?:编程|代码|英语|数学|设计|写作|人工智能|AI|一个技能|一些东西)$/i.test(normalized);
}

export function buildPlanningBrief(
  goal: string,
  previous: Partial<PlanningBrief>,
  model: Record<string, unknown>,
  submitted?: unknown,
  today?: string,
): PlanningBrief {
  const questions = boundedTextList(previous.clarification?.questions, 4, 160);
  const submittedAnswers = submitted && typeof submitted === "object" && !Array.isArray(submitted)
    ? submitted as Record<string, unknown> : {};
  const answers = Object.fromEntries(questions.flatMap((question) => {
    const value = submittedAnswers[question] ?? previous.clarification?.answers?.[question];
    return typeof value === "string" && value.trim() ? [[question, value.trim().slice(0, 1000)]] : [];
  }));
  const goalWithAnswers = [...Object.values(answers), goal].join("\n");
  const dateIn = (text: string) => isoDate(text.match(/\b\d{4}-\d{2}-\d{2}\b/)?.[0]);
  const relativeDeadline = ONE_MONTH.test(goal) && today ? previous.targetDate ?? oneMonthDeadline(today) : undefined;
  const rescheduledDate = Object.entries(answers).map(([question, answer]) =>
    /改到哪一天|延后到哪一天/.test(question) ? dateIn(answer) : undefined).find(Boolean);
  const explicitTarget = rescheduledDate ?? (relativeDeadline ? dateIn(goal) ?? relativeDeadline : dateIn(goalWithAnswers));
  const explicitHours = Number(goalWithAnswers.match(/每周(?:投入|可用)?\s*(\d+(?:\.\d+)?)\s*(?:小时|h\b)/i)?.[1]);
  const modelHours = typeof model.weekly_hours === "number" ? model.weekly_hours : undefined;
  const weeklyHours = explicitHours >= 0.5 && explicitHours <= 112 ? explicitHours
    : modelHours && modelHours >= 0.5 && modelHours <= 112 ? modelHours : previous.weeklyHours;

  const clarification = questions.length ? { questions, answers } : undefined;
  const brief: PlanningBrief = {
    targetDate: explicitTarget ?? isoDate(model.target_date) ?? previous.targetDate,
    weeklyHours,
    assumptions: boundedTextList(model.assumptions ?? previous.assumptions, 5, 180),
    milestones: previous.milestones ?? [],
    clarification,
  };
  if (!questions.length && (model.needs_clarification === true || needsClarification(goal, brief))) {
    const proposed = boundedTextList(model.questions, 4, 160);
    brief.clarification = { questions: hasAssignmentScopeGap(goal) ? ASSIGNMENT_QUESTIONS
      : proposed.length >= 2 ? proposed : DEFAULT_QUESTIONS };
  }
  return brief;
}

export function unansweredQuestions(brief: PlanningBrief): string[] {
  const clarification = brief.clarification;
  return clarification?.questions.filter((question) => !clarification.answers?.[question]) ?? [];
}

export function requestedPlanDays(goal: string, brief: PlanningBrief): number | undefined {
  const text = [...Object.values(brief.clarification?.answers ?? {}), goal].join("\n");
  const days = Number(text.match(/(?:为期\s*)?(\d{1,3})\s*天(?:学习|计划|内|[\s，。,.]|$)/)?.[1]);
  return Number.isInteger(days) && days >= 7 && days <= 365 ? days : undefined;
}

export function targetDayLimit(start: string, deadline?: string): number | undefined {
  if (!deadline) return undefined;
  const days = (Date.parse(deadline) - Date.parse(start)) / 86_400_000;
  return Number.isFinite(days) ? Math.floor(days) + 1 : undefined;
}

export function planMilestones(items: Array<{
  title: string; description: string; startDay: number; durationDays: number;
}>): Milestone[] {
  const count = Math.min(items.length, 4);
  return Array.from({ length: count }, (_, index) => {
    const item = items[Math.ceil((index + 1) * items.length / count) - 1];
    return { title: item.title, startDay: item.startDay, durationDays: item.durationDays, successCriteria: item.description };
  });
}
