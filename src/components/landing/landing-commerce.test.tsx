import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { LandingPage } from "./landing-page";

test("landing shows the purchase shortcut and shared planning credits when commerce is enabled", () => {
  const html = renderToStaticMarkup(<LandingPage commerceEnabled />);
  expect(html).toContain('aria-label="购买次数"');
  expect(html).toContain("初次规划和按意见重排共用");
  expect(html).toContain("登录后每天可用 1 次");
});

test("landing explains separate daily quotas when commerce is disabled", () => {
  const html = renderToStaticMarkup(<LandingPage commerceEnabled={false} />);
  expect(html).not.toContain('aria-label="购买次数"');
  expect(html).not.toContain("免费开始 · 试用 3 次");
  expect(html).not.toContain("首次试用含 3 次完整规划");
  expect(html).toContain("注册账号每天 5 次");
  expect(html).toContain("单独计入调整额度");
});
