"use client";

import { useCallback, useEffect, useRef } from "react";
import { auth } from "@/lib/auth-shim";
import { upsertTaskWithSubtasks } from "@/features/tasks/store";
import { createDemoTask, DEMO_GOAL, DEMO_TASK_ID, replanDemoTask } from "@/features/demo/demo-task";
import { analysisStageLabel } from "./analysis-pipeline";
import { INIT_STREAM, type AnalysisEntry } from "./analysis-types";

/** 演示复用的四个阶段，与真实分析共用同一套阶段模型（意图解析 → 资源检索 → 计划生成 → 核查修订）。 */
export const DEMO_RITUAL_STAGES = ["intent", "search", "plan", "validate"] as const;

export type DemoRitualPhase = (typeof DEMO_RITUAL_STAGES)[number];

/** 每阶段停留时长（毫秒）：演示只讲清节奏，不模拟真实模型耗时。 */
export const DEMO_RITUAL_STEP_MS = 900;

export interface DemoRitualStep {
  phase: DemoRitualPhase;
  label: string;
  /** 相对演示开始的延迟（毫秒）。 */
  delayMs: number;
}

/** 演示阶段时间表：阶段顺序与标签都取自真实流水线，保证动画表现与真实分析一致。 */
export function demoRitualSchedule(stepMs = DEMO_RITUAL_STEP_MS): DemoRitualStep[] {
  return DEMO_RITUAL_STAGES.map((phase, index) => ({
    phase,
    label: analysisStageLabel(phase),
    delayMs: stepMs * index,
  }));
}

type SetEntries = React.Dispatch<React.SetStateAction<AnalysisEntry[]>>;

export interface DemoRitualOptions {
  /** 重排模式：演示按建议本地重排一份计划（工时封顶 4 小时/天、排期拉长） */
  replan?: boolean;
}

/**
 * 演示仪式：本地按阶段推进 `stream.phase`，让规划弹层与右栏复用真实分析的动画，
 * 全程不请求任何接口；最后一个阶段结束后才把内置计划写进客户端 store。
 */
export function useDemoRitual(setEntries: SetEntries, stepMs = DEMO_RITUAL_STEP_MS) {
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const cancelled = useRef(false);

  useEffect(() => () => {
    cancelled.current = true;
    timers.current.forEach((timer) => clearTimeout(timer));
    timers.current = [];
  }, []);

  /** 取消演示：清掉待执行的阶段计时，并移除停在半途的演示条目。 */
  const stop = useCallback(() => {
    cancelled.current = true;
    timers.current.forEach((timer) => clearTimeout(timer));
    timers.current = [];
    setEntries((items) => items.filter((item) => !(item.taskId === DEMO_TASK_ID && !item.task)));
  }, [setEntries]);

  const start = useCallback((options: DemoRitualOptions = {}) => {
    stop();
    cancelled.current = false;
    const base = createDemoTask(auth.user?.id ?? "demo-user");
    const task = options.replan ? replanDemoTask(base) : base;
    const schedule = demoRitualSchedule(stepMs);
    const entry: AnalysisEntry = {
      taskId: task.id,
      taskTitle: task.title,
      rawInput: DEMO_GOAL,
      tags: ["编程", "入门"],
      topicCategory: "编程",
      stream: { ...INIT_STREAM, phase: schedule[0].phase, label: schedule[0].label },
      task: null,
    };
    setEntries((items) => [entry, ...items.filter((item) => item.taskId !== task.id)]);

    schedule.slice(1).forEach((step) => {
      timers.current.push(setTimeout(() => {
        if (cancelled.current) return;
        setEntries((items) => items.map((item) => item.taskId !== task.id
          ? item
          : { ...item, stream: { ...item.stream, phase: step.phase, label: step.label } }));
      }, step.delayMs));
    });

    const finishDelay = schedule[schedule.length - 1].delayMs + stepMs;
    timers.current.push(setTimeout(() => {
      if (cancelled.current) return;
      upsertTaskWithSubtasks(task);
      setEntries((items) => items.map((item) => item.taskId !== task.id
        ? item
        : { ...item, task, stream: { ...item.stream, phase: "done", label: options.replan ? "演示重排完成" : "演示计划已生成" } }));
    }, finishDelay));
  }, [setEntries, stepMs, stop]);

  return { start, stop };
}
