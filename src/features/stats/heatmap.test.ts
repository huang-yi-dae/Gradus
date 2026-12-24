import { describe, expect, test } from "bun:test";
import { buildStudyHeatmap } from "./heatmap";

describe("study heatmap", () => {
  const now = new Date("2026-12-24T15:00:00").getTime();

  test("生成 35 天网格并按当日完成数映射 0-3 强度档位", () => {
    const cells = buildStudyHeatmap(
      [
        new Date("2026-12-24T09:00:00"),
        new Date("2026-12-24T11:00:00"),
        new Date("2026-12-24T14:00:00"),
        new Date("2026-12-23T10:00:00"),
        new Date("2026-12-23T16:00:00"),
        new Date("2026-12-20T08:00:00"),
        null,
      ],
      35,
      now,
    );

    expect(cells).toHaveLength(35);
    const today = cells[cells.length - 1];
    expect(today.isToday).toBe(true);
    expect(today.count).toBe(3);
    expect(today.level).toBe(3);

    const yesterday = cells[cells.length - 2];
    expect(yesterday.count).toBe(2);
    expect(yesterday.level).toBe(2);

    const d20 = cells.find((c) => c.dateKey === "2026-12-20");
    expect(d20?.count).toBe(1);
    expect(d20?.level).toBe(1);
  });
});
