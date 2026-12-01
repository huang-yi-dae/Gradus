import { expect, test } from "bun:test";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

test("色值审计跳过测试和规格，仍拒绝新组件裸色值", () => {
  const cwd = mkdtempSync(join(tmpdir(), "gradus-color-audit-"));
  try {
    const components = join(cwd, "src", "components");
    mkdirSync(components, { recursive: true });
    mkdirSync(join(cwd, "scripts"));
    writeFileSync(join(cwd, "scripts", "color-baseline.json"), "{}");
    for (const file of ["example.test.tsx", "example.spec.tsx", "example.test.jsx", "example.spec.jsx"]) {
      writeFileSync(join(components, file), 'const fixtureColor = "#F5C518";');
    }
    const script = fileURLToPath(new URL("./color-audit.mjs", import.meta.url));
    const run = () => Bun.spawnSync([process.execPath, script], { cwd });
    expect(run().exitCode).toBe(0);

    writeFileSync(join(components, "example.tsx"), 'const color = "#ffffff";');
    const result = run();
    expect(result.exitCode).toBe(1);
    const error = result.stderr.toString();
    expect(error).toContain("src/components/example.tsx");
    expect(error).not.toContain("example.test");
    expect(error).not.toContain("example.spec");
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});
