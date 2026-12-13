export const timeFeedbackLabels = {
  faster: "比预计快",
  as_expected: "符合预期",
  slower: "比预计慢",
} as const;

export type TimeFeedback = keyof typeof timeFeedbackLabels;

export function isTimeFeedback(value: unknown): value is TimeFeedback {
  return typeof value === "string" && Object.hasOwn(timeFeedbackLabels, value);
}
