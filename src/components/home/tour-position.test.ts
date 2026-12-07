import { expect, test } from "bun:test";

import { getTourMaskRects, getTourSpotlightRect } from "./tour-position";

function rect(top: number, left: number, width: number, height: number): DOMRect {
  return { top, left, width, height, right: left + width, bottom: top + height } as DOMRect;
}

test("高亮孔与红框使用相同的外缘矩形", () => {
  const target = rect(100, 200, 60, 40);
  const spotlight = getTourSpotlightRect(target, 1440, 900);
  const masks = getTourMaskRects(target, 1440, 900);

  expect(spotlight).toEqual({ top: 94, left: 194, right: 266, bottom: 146, width: 72, height: 52 });
  expect(masks).toEqual([
    { top: 0, right: 0, left: 0, height: 94 },
    { top: 146, right: 0, bottom: 0, left: 0 },
    { top: 94, left: 0, width: 194, height: 52 },
    { top: 94, right: 0, width: 1174, height: 52 },
  ]);
});

test("目标贴近视口边缘时高亮与红框一起夹取到视口内", () => {
  const target = rect(3, 2, 48, 37);
  const spotlight = getTourSpotlightRect(target, 390, 844);

  expect(spotlight).toEqual({ top: 0, left: 0, right: 56, bottom: 46, width: 56, height: 46 });
});
