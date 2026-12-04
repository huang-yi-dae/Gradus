# Gradus UI 替换实施前基线

- 日期：2026-12-04
- 阶段：实施前
- 范围：`ds:imports`、`ds:tokens`、`ds:vars`、`lint`

## 命令结果

| 命令 | 退出码 | 结果 |
|---|---:|---|
| `bun run ds:imports` | 0 | 0 违规，基线棘轮未恶化 |
| `bun run ds:tokens` | 0 | 885 处阻断级违规 / 76 个文件；0 回归；3 个文件可收紧 |
| `bun run ds:vars` | 0 | 6 处基线豁免局部变量；32 个零引用 Token 候选 |
| `bun run lint` | 0 | 0 errors，9 warnings |

## Lint 既有警告

- `.local/session-inspect-ui.mjs`：1 个未使用变量警告。
- `scripts/ds-check/_lib.mjs`：1 个未使用导入警告。
- `scripts/ds-check/ds-check-tokens.mjs`：1 个未使用变量警告。
- `scripts/ds-check/ds-report.mjs`：1 个未使用导入警告。
- `src/components/task/task-detail-page-v2.tsx`：1 个未使用变量警告。
- `src/lib/auth/env.ts`：1 个无效 eslint-disable 警告。
- `src/lib/fetchers/arxiv.ts`：1 个未使用函数警告。
- `src/lib/membership/quota.ts`：2 个未使用变量警告。

## 回归判定

- 实施后 `ds:imports`、`ds:tokens`、`ds:vars` 必须继续 exit 0。
- `ds:tokens` 新增回归必须为 0；历史违规只允许减少。
- `lint` 不得新增 error；新增 warning 需要记录并尽量清零。
- 最终验收另跑完整测试与 build。
