import type { TaskWithSubtasks } from "@/lib/api/tasks";
import type { Subtask } from "@/lib/db/schema";
import { addDays } from "@/lib/dates";

export const DEMO_TASK_ID = "demo-scripting-plan";
export const DEMO_GOAL = "从零学习脚本编程，能编写简单程序";

const START_DATE = addDays(new Date(), -2);

function subtask(
  overrides: Partial<Subtask> & Pick<Subtask, "id" | "title" | "startDay" | "sortOrder">
): Subtask {
  return {
    taskId: DEMO_TASK_ID,
    description: null,
    durationDays: 2,
    completed: false,
    resources: null,
    topic: "编程",
    urgency: null,
    importance: null,
    keywords: null,
    completedAt: null,
    timeFeedback: null,
    experience: null,
    learningMethod: null,
    bloomLevel: null,
    deepWorkHours: null,
    createdAt: START_DATE,
    ...overrides,
  };
}

/** 内置演示计划：只存在于客户端 store，不创建数据库任务，也不触发 AI / 搜索。 */
export function createDemoTask(userId: string): TaskWithSubtasks {
  return {
    id: DEMO_TASK_ID,
    userId,
    planningBrief: {},
    title: "脚本编程入门：从零到第一个小工具",
    rawInput: DEMO_GOAL,
    tags: JSON.stringify(["编程", "入门"]),
    startDate: START_DATE,
    status: "active",
    archivedAt: null,
    totalDays: 14,
    createdAt: START_DATE,
    updatedAt: START_DATE,
    subtasks: [
      subtask({
        id: "demo-subtask-1",
        title: "认识变量、条件与循环",
        startDay: 0,
        sortOrder: 0,
        durationDays: 2,
        completed: true,
        completedAt: addDays(START_DATE, 1),
        bloomLevel: 1,
        deepWorkHours: 3,
        keywords: JSON.stringify(["变量", "条件", "循环"]),
        description: "阅读 Python 基础教程前两章；\n用 10 个小练习熟悉变量、if 和 for；\n整理一份常见报错清单。",
      }),
      subtask({
        id: "demo-subtask-2",
        title: "写出第一个命令行小工具",
        startDay: 2,
        sortOrder: 1,
        durationDays: 3,
        bloomLevel: 2,
        deepWorkHours: 4,
        urgency: 4,
        importance: 5,
        keywords: JSON.stringify(["Python", "命令行", "输入输出"]),
        resources: JSON.stringify([
          {
            type: "article",
            title: "Python 官方教程：解释器与脚本",
            url: "https://docs.python.org/zh-cn/3/tutorial/interpreter.html",
            platform: "docs.python.org",
            trust_level: "verified",
            authority_score: 9.2,
            url_status: "ok",
          },
          {
            type: "article",
            title: "Python 输入与输出",
            url: "https://docs.python.org/zh-cn/3/tutorial/inputoutput.html",
            platform: "docs.python.org",
            trust_level: "verified",
            authority_score: 9.2,
            url_status: "ok",
          },
        ]),
        description: "做一个单词计数脚本；\n支持读取文本文件并输出词频前 10；\n为非法文件路径添加友好提示。",
      }),
      subtask({
        id: "demo-subtask-3",
        title: "处理文件与异常",
        startDay: 5,
        sortOrder: 2,
        durationDays: 3,
        bloomLevel: 3,
        deepWorkHours: 4.5,
        keywords: JSON.stringify(["文件", "异常", "上下文管理器"]),
        description: "使用 with 管理文件句柄；\n分别处理文件不存在、编码错误和空文件；\n为每种情况补充一个测试。",
      }),
      subtask({
        id: "demo-subtask-4",
        title: "拆解并测试一个小项目",
        startDay: 8,
        sortOrder: 3,
        durationDays: 3,
        bloomLevel: 4,
        deepWorkHours: 5,
        keywords: JSON.stringify(["模块", "测试", "重构"]),
        description: "把脚本拆成读取、统计、输出三个模块；\n为核心统计函数补充单元测试；\n记录一次重构前后的差异。",
      }),
      subtask({
        id: "demo-subtask-5",
        title: "重构并展示你的作品",
        startDay: 11,
        sortOrder: 4,
        durationDays: 3,
        bloomLevel: 5,
        deepWorkHours: 5,
        keywords: JSON.stringify(["README", "演示", "复盘"]),
        description: "补充 README 和使用示例；\n录制 3 分钟演示；\n写下下一步学习计划。",
      }),
    ],
  };
}

export function isDemoTaskId(taskId: string): boolean {
  return taskId === DEMO_TASK_ID;
}

/**
 * 演示重排：把每日深度工时压到 4 小时以内并逐条拉长工期，
 * 让「日均深度工时高于可持续阈值」这条建议在重排后消失。
 * 纯本地推演，不调用 AI、搜索或额度接口。
 */
export function replanDemoTask(task: TaskWithSubtasks): TaskWithSubtasks {
  const dailyCap = 4;
  let cursor = 0;
  const subtasks = task.subtasks.map((subtask) => {
    const durationDays = Math.max(1, subtask.durationDays ?? 1) + 1;
    const hours = subtask.deepWorkHours ?? 3;
    const next: Subtask = {
      ...subtask,
      durationDays,
      deepWorkHours: Math.min(hours, dailyCap),
      startDay: cursor,
    };
    cursor += durationDays;
    return next;
  });
  return { ...task, totalDays: cursor, subtasks };
}
