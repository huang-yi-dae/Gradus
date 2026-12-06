/** Keep actionable Chinese messages and fall back for technical errors. */
export function displayError(message: string | undefined, fallback: string, chinese: boolean): string {
  if (!message) return fallback;
  if (!chinese) return message;
  if (/^[^<>A-Za-z]*[\u3400-\u9fff][^<>A-Za-z]*$/.test(message)) return message;
  return fallback;
}
