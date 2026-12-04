import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";

import { CheckBox, CheckMark } from "./check-box";

test("CheckBox done renders an SVG check instead of a text glyph", () => {
  const markup = renderToStaticMarkup(<CheckBox state="done" />);
  expect(markup).toContain("<svg");
  expect(markup).not.toContain("✓");
  expect(markup).toContain('role="checkbox"');
  expect(markup).toContain('aria-checked="true"');
  expect(markup).toContain('aria-label="标记为未完成"');
});

test("CheckMark done uses the same SVG check language", () => {
  const markup = renderToStaticMarkup(<CheckMark state="done" />);
  expect(markup).toContain("<svg");
  expect(markup).not.toContain("✓");
});

test("CheckBox live keeps the pulse dot", () => {
  const markup = renderToStaticMarkup(<CheckBox state="live" />);
  expect(markup).toContain("animate-pulse");
  expect(markup).not.toContain("<svg");
});
