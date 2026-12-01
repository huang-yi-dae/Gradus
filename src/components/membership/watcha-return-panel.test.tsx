import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { WatchaReturnPanel } from "./watcha-return-panel";

test("没有可归属的购买意图时回跳不显示付款成功", () => {
  const markup = renderToStaticMarkup(<WatchaReturnPanel sku="pack10" />);
  expect(markup).toContain("未找到本次购买记录");
  expect(markup).not.toContain("支付成功");
});
