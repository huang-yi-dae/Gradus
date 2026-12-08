import { describe, expect, test } from "bun:test";

import { chinaToday } from "./dates";

describe("chinaToday", () => {
  test("UTC 傍晚已进入东八区次日，取到的是次日", () => {
    // 2026-12-08 16:30 UTC = 2026-12-09 00:30 北京时间
    const day = chinaToday(new Date("2026-12-08T16:30:00Z"));
    expect([day.getFullYear(), day.getMonth() + 1, day.getDate()]).toEqual([2026, 12, 9]);
  });

  test("UTC 白天与东八区同日", () => {
    // 2026-12-08 06:00 UTC = 2026-12-08 14:00 北京时间
    const day = chinaToday(new Date("2026-12-08T06:00:00Z"));
    expect([day.getFullYear(), day.getMonth() + 1, day.getDate()]).toEqual([2026, 12, 8]);
  });

  test("跨年边界：12-31 16:00 UTC 是 1 月 1 日", () => {
    const day = chinaToday(new Date("2026-12-31T16:00:00Z"));
    expect([day.getFullYear(), day.getMonth() + 1, day.getDate()]).toEqual([2027, 1, 1]);
  });

  test("返回的是本地零点，便于与自然日比较", () => {
    const day = chinaToday(new Date("2026-12-08T16:30:00Z"));
    expect([day.getHours(), day.getMinutes(), day.getSeconds()]).toEqual([0, 0, 0]);
  });
});
