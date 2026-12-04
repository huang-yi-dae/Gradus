import { afterEach, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { analyzeAdoption, routeFromFile } from "./ds-check-ui-adoption.mjs";

const tempDirs = [];

function fixture(files) {
  const root = mkdtempSync(join(tmpdir(), "gradus-ui-adoption-"));
  tempDirs.push(root);
  for (const [rel, content] of Object.entries(files)) {
    const abs = join(root, rel);
    mkdirSync(dirname(abs), { recursive: true });
    writeFileSync(abs, content);
  }
  return root;
}

function mapWith(entry, components = []) {
  return { routes: [{ route: "/", entry, components, primitives: ["Button"], checkpoints: [] }] };
}

afterEach(() => {
  for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

test("路由转换支持根页面和动态页面", () => {
  const root = fixture({});
  expect(routeFromFile(root, join(root, "src/app/page.tsx"))).toBe("/");
  expect(routeFromFile(root, join(root, "src/app/task/[id]/page.tsx"))).toBe("/task/[id]");
});

test("未登记页面必须报告", () => {
  const root = fixture({ "src/app/page.tsx": "export default function Page() { return null; }" });
  const result = analyzeAdoption({ root, map: { routes: [] } });
  expect(result.ok).toBe(false);
  expect(result.unregisteredPages).toEqual(["/"]);
});

test("采用表引用缺失文件必须失败", () => {
  const root = fixture({});
  const result = analyzeAdoption({ root, map: mapWith("src/app/page.tsx") });
  expect(result.ok).toBe(false);
  expect(result.missingFiles).toEqual([{ route: "/", file: "src/app/page.tsx" }]);
});

test("入口与功能组件都无 UI 原语导入时必须报告", () => {
  const root = fixture({
    "src/app/page.tsx": "export default function Page() { return null; }",
    "src/components/feature.tsx": "export function Feature() { return null; }",
  });
  const result = analyzeAdoption({
    root,
    map: mapWith("src/app/page.tsx", ["src/components/feature.tsx"]),
  });
  expect(result.ok).toBe(false);
  expect(result.pagesWithoutUiImports).toEqual(["/"]);
});

test("登记页面使用 UI 原语时通过", () => {
  const root = fixture({
    "src/app/page.tsx": 'import { Button } from "@/components/ui/button"; export default function Page() { return <Button />; }',
  });
  const result = analyzeAdoption({ root, map: mapWith("src/app/page.tsx") });
  expect(result.ok).toBe(true);
  expect(result.registeredPages).toBe(1);
});

test("Token 债务按登记文件汇总", () => {
  const root = fixture({
    "src/app/page.tsx": 'import { Button } from "@/components/ui/button"; export default function Page() { return <Button />; }',
  });
  const result = analyzeAdoption({
    root,
    map: mapWith("src/app/page.tsx"),
    tokenViolations: [
      { file: "src/app/page.tsx" },
      { file: "src/app/page.tsx" },
      { file: "src/components/other.tsx" },
    ],
  });
  expect(result.ok).toBe(true);
  expect(result.tokenDebtByFile).toEqual({ "src/app/page.tsx": 2 });
});
