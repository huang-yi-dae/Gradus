/**
 * ds-check-ui-adoption —— Gradus 页面与 UI 原语采用关系检查。
 * 读取 ui-adoption-map.json，报告未登记页面、缺失文件、无 UI 原语页面和 Token 债务。
 *
 * 用法：node scripts/ds-check/ds-check-ui-adoption.mjs [--json]
 */
import { existsSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { ROOT, walk, cleanedLines, isMain } from "./_lib.mjs";
import { runCheck as tokensCheck } from "./ds-check-tokens.mjs";

const JSON_OUT = process.argv.includes("--json");
const RE_UI_IMPORT = /from\s+["']@\/components\/ui(?:\/[\w-]+)?["']/;

export function routeFromFile(root, file) {
  const rel = relative(root, file).replace(/\\/g, "/");
  if (rel === "src/app/page.tsx") return "/";
  return `/${rel.replace(/^src\/app\//, "").replace(/\/page\.tsx$/, "")}`;
}

export function loadAdoptionMap(root = ROOT) {
  return JSON.parse(readFileSync(join(root, "scripts", "ds-check", "ui-adoption-map.json"), "utf8"));
}

export function collectPages(root = ROOT) {
  return walk(join(root, "src", "app"), [".tsx"])
    .filter((file) => file.endsWith("/page.tsx") || file.endsWith("\\page.tsx"));
}

export function analyzeAdoption({ root = ROOT, map, tokenViolations = [] }) {
  const routes = map?.routes ?? [];
  const registeredRoutes = new Set(routes.map((item) => item.route));
  const registeredFiles = new Set();
  const missingFiles = [];
  const pagesWithoutUiImports = [];

  for (const item of routes) {
    const files = [item.entry, ...(item.components ?? [])];
    let usesUi = false;
    for (const rel of files) {
      registeredFiles.add(rel);
      const abs = join(root, rel);
      if (!existsSync(abs)) {
        missingFiles.push({ route: item.route, file: rel });
        continue;
      }
      if (cleanedLines(abs).some(({ text }) => RE_UI_IMPORT.test(text))) usesUi = true;
    }
    if (!usesUi) pagesWithoutUiImports.push(item.route);
  }

  const unregisteredPages = collectPages(root)
    .map((file) => routeFromFile(root, file))
    .filter((route) => !registeredRoutes.has(route));

  const tokenDebtByFile = {};
  for (const violation of tokenViolations) {
    if (!registeredFiles.has(violation.file)) continue;
    tokenDebtByFile[violation.file] = (tokenDebtByFile[violation.file] ?? 0) + 1;
  }

  const ok = missingFiles.length === 0 && unregisteredPages.length === 0 && pagesWithoutUiImports.length === 0;
  return {
    ok,
    registeredPages: routes.length,
    unregisteredPages,
    missingFiles,
    pagesWithoutUiImports,
    tokenDebtByFile,
    summary: ok
      ? `${routes.length} 个页面已登记，无缺失文件或未接入 UI 原语页面`
      : `${unregisteredPages.length} 个未登记页面，${missingFiles.length} 个缺失文件，${pagesWithoutUiImports.length} 个无 UI 原语页面`,
  };
}

export async function runCheck() {
  const map = loadAdoptionMap();
  const tokens = await tokensCheck();
  return analyzeAdoption({ map, tokenViolations: tokens.violations });
}

async function main() {
  const result = await runCheck();
  if (JSON_OUT) console.log(JSON.stringify(result, null, 2));
  else {
    console.log("── ds-check-ui-adoption（Gradus 页面采用）──");
    console.log(result.summary);
    if (result.unregisteredPages.length) console.log(`未登记页面：${result.unregisteredPages.join(", ")}`);
    if (result.missingFiles.length) {
      console.log("缺失文件：");
      for (const item of result.missingFiles) console.log(`  - ${item.route}: ${item.file}`);
    }
    if (result.pagesWithoutUiImports.length) console.log(`无 UI 原语页面：${result.pagesWithoutUiImports.join(", ")}`);
    const debt = Object.values(result.tokenDebtByFile).reduce((sum, count) => sum + count, 0);
    console.log(`登记文件 Token 债务：${debt} 处（由 ds:tokens 基线棘轮把关）`);
  }
  if (!result.ok) process.exit(1);
}

if (isMain(import.meta)) main();
