export interface PlanSubtask {
  title: string;
  description: string;
  duration_days: number;
  start_day: number;
  priority?: number;
  bloom_level: number;
  deep_work_hours: number;
  learning_method?: string;
  resource_indices?: number[];
}

export interface PlanResult {
  subtasks: PlanSubtask[];
}

interface PlanContext {
  estimatedHours: number;
  targetDays?: number;
  minDays?: number;
  resourceCount?: number;
}

function within(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;
}

export function validatePlanContract(plan: PlanResult, context: PlanContext): string[] {
  if (!Array.isArray(plan?.subtasks) || !plan.subtasks.length) return ["subtasks"];
  const errors: string[] = [];
  const durations = new Set<number>();
  let nextDay = 0;
  let totalHours = 0;
  for (const [i, task] of plan.subtasks.entries()) {
    if (!task || typeof task.title !== "string" || !task.title.trim()
      || typeof task.description !== "string" || !task.description.trim()) {
      errors.push(`subtasks[${i}].text`);
      continue;
    }
    const { duration_days, start_day, bloom_level, deep_work_hours, resource_indices, priority, learning_method } = task;
    if (!within(start_day, nextDay, Number.MAX_SAFE_INTEGER) || (i === 0 && start_day !== 0))
      errors.push(`subtasks[${i}].start_day`);
    if (!within(duration_days, 1, 5) || !Number.isInteger(duration_days))
      errors.push(`subtasks[${i}].duration_days`);
    else if (Number.isSafeInteger(start_day)) nextDay = start_day + duration_days;
    if (!within(bloom_level, 1, 6) || !Number.isInteger(bloom_level))
      errors.push(`subtasks[${i}].bloom_level`);
    if (!within(deep_work_hours, 0.5, 3)) errors.push(`subtasks[${i}].deep_work_hours`);
    else {
      durations.add(deep_work_hours);
      totalHours += deep_work_hours * duration_days;
    }
    if (resource_indices !== undefined && (!Array.isArray(resource_indices)
      || resource_indices.some((index) => !Number.isSafeInteger(index) || index < 0
        || (context.resourceCount !== undefined && index >= context.resourceCount))))
      errors.push(`subtasks[${i}].resource_indices`);
    if (priority !== undefined && !within(priority, 1, 5)) errors.push(`subtasks[${i}].priority`);
    if (learning_method !== undefined && typeof learning_method !== "string")
      errors.push(`subtasks[${i}].learning_method`);
  }
  if (plan.subtasks.length > 1 && durations.size === 1) errors.push("uniform_hours");
  if (context.minDays !== undefined && nextDay < context.minDays) errors.push("minimum_days");
  if (context.targetDays !== undefined && nextDay > context.targetDays) errors.push("target_days");
  if (context.estimatedHours > 0 && (totalHours < context.estimatedHours * 0.5
    || totalHours > context.estimatedHours * 2)) errors.push("estimated_hours");
  return errors;
}

export function parseAnalyzePlan(text: string, context: PlanContext = { estimatedHours: 0 }): PlanResult {
  let plan: PlanResult;
  try {
    plan = JSON.parse(text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "")) as PlanResult;
  } catch {
    throw new Error("INVALID_PLAN: invalid_json");
  }
  const errors = validatePlanContract(plan, context);
  if (errors.length) throw new Error(`INVALID_PLAN: ${errors.join(",")}`);
  return plan;
}
