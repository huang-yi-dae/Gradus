import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";

import type { ResourceIconName } from "@/lib/resource-display";
import { ResourceIcon } from "./resource-icon";

const NAMES: ResourceIconName[] = [
  "check",
  "arrow-up-right",
  "lock",
  "x",
  "clock",
  "circle",
  "sparkles",
  "history",
  "shield-check",
  "building",
  "users",
  "pen-line",
  "circle-help",
];

test("每个资源图标键都渲染为 SVG", () => {
  for (const name of NAMES) {
    const markup = renderToStaticMarkup(<ResourceIcon name={name} />);
    expect(markup).toContain("<svg");
    expect(markup).toContain('aria-hidden="true"');
  }
});
