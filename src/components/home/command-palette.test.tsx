import { expect, test } from "bun:test";

import { NAV_ITEMS, navItemForView, type NavView } from "../layout/nav-items";

const VIEWS: NavView[] = ["today", "plans", "steps", "timeline", "calendar"];

test("导航图标只有一个真源", () => {
  for (const view of VIEWS) {
    const expected = NAV_ITEMS.find((item) => item.id === view);
    expect(expected).toBeDefined();
    expect(navItemForView(view)).toBe(expected);
  }
});

test("未知视图不能静默返回错误图标", () => {
  expect(() => navItemForView("unknown" as NavView)).toThrow();
});
