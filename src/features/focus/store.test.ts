import { describe, expect, test, beforeEach } from "bun:test";
import {
  __resetFocusStoreForTests,
  extendFocus,
  getFocusSnapshot,
  resetFocus,
  setFocusPreset,
  startFocus,
  stopFocus,
  tickFocus,
  toggleFocusRunning,
} from "./store";

const TARGET = {
  taskId: "task-1",
  subtaskId: "sub-1",
  title: "练习清洗真实数据",
  bloomLevel: 3,
};

describe("focus timer store", () => {
  const t0 = new Date("2026-12-24T10:00:00.000Z").getTime();

  beforeEach(() => {
    __resetFocusStoreForTests(t0);
  });

  test("开始专注、走表、暂停与累计今日专注秒数", () => {
    startFocus(TARGET, 25, t0);
    expect(getFocusSnapshot().running).toBe(true);
    expect(getFocusSnapshot().remainingSec).toBe(1500);

    const r1 = tickFocus(t0 + 65_000);
    expect(r1.finished).toBe(false);
    expect(getFocusSnapshot().remainingSec).toBe(1435);
    expect(getFocusSnapshot().completedTodaySec).toBe(65);

    toggleFocusRunning(t0 + 70_000);
    expect(getFocusSnapshot().running).toBe(false);
    expect(getFocusSnapshot().completedTodaySec).toBe(70);

    resetFocus(t0 + 75_000);
    expect(getFocusSnapshot().remainingSec).toBe(1500);
    expect(getFocusSnapshot().completedTodaySec).toBe(70);
  });

  test("倒计时归零触发 finished 且不再为负", () => {
    startFocus(TARGET, 1, t0);
    const res = tickFocus(t0 + 90_000);
    expect(res.finished).toBe(true);
    expect(getFocusSnapshot().running).toBe(false);
    expect(getFocusSnapshot().remainingSec).toBe(0);
    expect(getFocusSnapshot().completedTodaySec).toBe(60);
  });

  test("切换预设时长与关闭专注条保留今日累计", () => {
    startFocus(TARGET, 25, t0);
    setFocusPreset(15, t0 + 30_000);
    expect(getFocusSnapshot().durationSec).toBe(900);
    expect(getFocusSnapshot().remainingSec).toBe(900);
    expect(getFocusSnapshot().running).toBe(false);
    expect(getFocusSnapshot().completedTodaySec).toBe(30);

    stopFocus(t0 + 35_000);
    expect(getFocusSnapshot().target).toBeNull();
    expect(getFocusSnapshot().completedTodaySec).toBe(30);
  });

  test("心流延长 +5m 会累加剩余与总时长并自动恢复计时", () => {
    startFocus(TARGET, 1, t0);
    tickFocus(t0 + 60_000);
    expect(getFocusSnapshot().remainingSec).toBe(0);
    expect(getFocusSnapshot().running).toBe(false);

    extendFocus(5, t0 + 65_000);
    expect(getFocusSnapshot().running).toBe(true);
    expect(getFocusSnapshot().remainingSec).toBe(300);
    expect(getFocusSnapshot().durationSec).toBe(360);
  });
});
