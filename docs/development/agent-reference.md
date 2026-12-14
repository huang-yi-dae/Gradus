# Gradus Development Reference

This is on-demand reference material for changes to Gradus. The repository-level [AGENTS.md](../../AGENTS.md) contains the rules that apply to every task.

## Project layout

| Area | Primary locations |
|---|---|
| Routes | `src/app/`; landing is `/`, product shell is `/app`, task detail is `/task/[id]`, and `/task/parity-probe` supplies fixed visual fixtures. |
| API | `src/app/api/**/route.ts`; each route owns its HTTP boundary. |
| UI | `src/components/` grouped by `ui`, `home`, `task`, `landing`, `layout`, `auth`, `membership`, `share`, `errors`, `user-profile`, and `i18n`. |
| Domain code | `src/lib/auth`, `db`, `api`, `ai`, `fetchers`, `i18n`, plus scheduling and resource modules. |
| Design | `src/app/globals.css` is the token source; `output/拾级Gradus-设计预览.html` is the visual reference; `scripts/` contains deterministic audits plus the `check:env` deployment self-check. |
| Deployment | `DEPLOY.md` is the executable runbook (clone → install → env check → local preview → platform decision → deploy → domain → acceptance). `Dockerfile` and `.dockerignore` build a Bun-based image; the image carries `.next` + `node_modules` and runs `next start` because this repository's `output: "standalone"` branch does not produce `.next/standalone`. |

## Runtime configuration

Use `.env.example` as the complete variable list. Production requires:

- `DATABASE_URL`
- `AUTH_SECRET` with at least 32 characters
- an AI provider: `GEMINI_API_KEY`, or the BYOK trio `AI_PROVIDER_BASE_URL`, `AI_PROVIDER_API_KEY`, and `AI_PROVIDER_MODEL`

`AI_PROVIDER_MODE=gemini|byok` can force a provider. Resource search tries Doubao, Tencent YuanBao Search, Bocha, Tavily, SerpAPI, then Brave. Bocha reads the server-side `BoCha_API_KEY`. YuanBao Search needs both `YuanBao_Search_SecretId` and `YuanBao_Search_SecretKey`. It uses the server-only Tencent Cloud `wsa` service, `SearchPro` version `2025-05-08`, and synchronized UTC timestamps. Long-term keys use no token. Redeploy after rotating deployment secrets. The search chain skips unavailable providers and falls back to search links when none return eligible results. [Tencent Cloud SearchPro reference](https://cloud.tencent.com/document/product/1806/121811) · [Bocha Web Search reference](https://docs.bocha.cn/api/web-search)

Cron, email verification, Watcha OAuth, Android release checking, and workspace imports each have separate optional variables in `.env.example`.

Error monitoring is optional and off when the DSN is empty. `NEXT_PUBLIC_SENTRY_DSN` is the only variable the SDKs read, and it reaches the browser bundle, so it must hold a public DSN only. `SENTRY_AUTH_TOKEN` plus `SENTRY_ORG` / `SENTRY_PROJECT` are build-time only, used to upload source maps from Vercel; never commit them. Initialization lives in `src/instrumentation.ts` (server and edge via `NEXT_RUNTIME`, plus `onRequestError`) and `src/instrumentation-client.ts` (browser, Next 15+ entry point that replaces `sentry.client.config.ts`). Tracing samples `tracesSampleRate: 0.1`; errors are not sampled. Session Replay and the Feedback widget are deliberately not enabled. `withSentryConfig` in `next.config.ts` makes the Sentry plugin generate `src/app/sentry-tunnel/route.js` during Vercel builds; the path is gitignored because the file is regenerated on every build.

Administrators can override the search and model orders at `/admin/providers` after applying migration `0013_provider_routing`. Credentials and endpoint URLs remain in server environment variables. `GEMINI_MODEL` is optional. When both model channels are configured, use it to choose the Gemini model independently of the BYOK `AI_PROVIDER_MODEL`. The model order overrides `AI_PROVIDER_MODE` once saved. Restoring the default clears the override. [Planning and routing](../knowledge/tasks-and-planning.md)

`bun run check:env` is the self-check for this section: it reports missing or malformed variables, resolves which AI branch will actually run (same precedence as `resolveProvider()` in `src/lib/ai-client.ts`), and never prints a secret value — only presence, length, and source file. `--connect` additionally verifies database connectivity, table count, and whether the drizzle migration table exists; `--file <path>` checks a specific env file; `--json` is machine-readable; `--mode local` relaxes the production-only `AUTH_SECRET` requirement. It exits non-zero when a blocking item is missing, so it can gate a deployment.

Commerce is disabled by default. The public Gradus deployment uses `GRADUS_PAYMENT_PROVIDER=watcha`, `GRADUS_COMMERCE_ENABLED=true`, `GRADUS_PUBLIC_ORIGIN`, and server-only `WATCHA_PAY_*` values for its 10/30 planning packs. The Production switch was enabled on 2026-10-25; a real buyer's payment, return, entitlement delivery, and consumption remain unverified. Other self-hosted deployments do not inherit this configuration. See [PAYATHON submission status](../submissions/payathon-2026.md) for the current launch gate and [implementation history](../plans/2026-10-14-payathon-implementation.md) for the sandbox and migration record.

## Authentication and users

- `src/middleware.ts` creates or renews a temporary JWT session for protected API requests. Cron and public registration/login routes are excluded.
- `src/lib/auth/index.ts` exposes `requireAuth(request)`. Call it first in a protected handler and scope every operation to the returned `userId`.
- `requireAuth` must confirm the user against the persistent database, never an in-process fallback cache. If a valid JWT has no matching user row, it clears that stale session; the next protected request receives a fresh temporary account through middleware.
- `src/lib/auth-shim.ts` provides client-side `auth` and `useSessionUser`; `src/lib/auth/user-provider.tsx` provides the server-rendered user to the client store.
- Sessions use the `__Host-session` cookie. Do not add browser-side authorization headers.
- Registration merges the active temporary account's task data. When changing session behavior, preserve this ownership boundary.

## AI planning, resources, and scheduling

The planning entry point is `src/app/api/tasks/[id]/analyze/route.ts`. Clients can request `Accept: application/x-ndjson` for stage events and a final result. The route also supports ordinary JSON and may return it directly for preflight errors or clarification. The pipeline runs these steps:

1. Fetch content from an input URL when possible.
2. Infer intent with `src/lib/ai/prompts.ts`; return 2–4 clarification questions when the goal lacks essential constraints.
3. Generate resource search intents, resolve real links through `src/lib/tavily.ts` and its registered search providers, then validate them.
4. Generate 4 to 8 scheduled subtasks with Bloom levels, deep-work hours, and milestones.
5. Validate the plan and regenerate it with a bounded retry policy when structure, resources, or time budget checks fail.

The workspace and planning dialog show only server-reported stages. Submit clarification answers on the same task via `answers`. Clarification preserves the brief without charging a planning credit. See the [analysis API contract](../PRD.md#62-关键接口详解).

`src/lib/scheduler.ts` owns cross-task start dates, daily slot allocation, Bloom sequencing, and review-node suggestions. Keep scheduling user-scoped and do not move AI calls into client components.

## API surface

The route directory is the source of truth. Current groups are:

| Group | Routes |
|---|---|
| Auth | `auth/register`, `login`, `logout`, `me`, `config`, `send-code`, `reset-password`, `reset-password/code`, and `oauth/watcha` (plus `oauth/watcha/callback`). |
| Tasks | `tasks`, `tasks/[id]`, `tasks/[id]/archive`, `tasks/[id]/analyze`, `tasks/[id]/routes` (own route-version history), `tasks/[id]/subtasks/[subtaskId]` (completion plus voluntary time/experience feedback), and `subtasks`. |
| User and membership | `user/profile`, `user/stats`, `user/membership`, `user/instruction`, `user/learning-preferences` (GET preview, PATCH enable/disable), `user/account/code`, `user/account/email`, `user/account/merge`, `user/account/password`, `user/guest-migration` (GET summary, POST migrate/discard pending guest data), `membership/codes`, `membership/records`, and `membership/redeem`. |
| Payments | `payments/summary`, `payments/watcha/access`, `payments/orders`, `payments/orders/[id]`, and `payments/alipay/notify`; the Watcha routes serve the current public purchase flow. |
| Resources | `resources/library` (own learning-resource library: GET list/catalog, POST manual course add or recheck, PATCH rating), and `resources/preview` fetches and summarizes a single URL for the in-app resource preview. |
| Other services | `notifications`, `notifications/cron/daily-digest`, `notifications/test`, `cron/cleanup`, `cron/resource-recheck`, `calendar/ics`, `admin/providers`, `admin/courses` (public-course candidate review), `certificates/[code]` (public certificate lookup), `app/check-update`, and `mcp` (MCP server endpoint). |

## Database

Schemas live in `src/lib/db/schema/`, queries in `src/lib/db/queries/`, and migrations in `src/lib/db/migrations/`. Use `bun run db:generate`, `bun run db:migrate`, `bun run db:push`, and `bun run db:studio` as appropriate. Do not alter schema or migration history without an explicit data-change task. Deployments including the learning library must apply migrations `0017`–`0022` (library tables, resource ratings, course reviews, route execution, learning preferences) before release; ownership and behavior rules are in [identity-and-data](../knowledge/identity-and-data.md) and [tasks-and-planning](../knowledge/tasks-and-planning.md).

## UI and design verification

Use the design-system documents before changing UI. The useful checks are:

| Command | When to use it |
|---|---|
| `bun run audit:tokens` | Design tokens or global theme values change. |
| `bun run audit:design` | Layout, typography, responsive behavior, or accessibility changes. |
| `bun run audit:parity -- --live=http://localhost:3000` | Compare the running implementation with the visual reference. |
| `bun run audit:modals` | A modal or other interactive overlay changes. |
| `bun run audit:colors` | Component color usage changes. |
| `bun run ds:tokens`, `ds:imports`, `ds:vars`, `ds:ui` | UI implementation, token usage, or page adoption changes. |
| `bun run lint` | Includes the `gradus/icon-stroke` rule for UI icons. |

Without a local database, use `/task/parity-probe` for task/detail visual checks. The audits measure browser-computed values; do not replace them with subjective visual comparison.

## Related documents

- [Product requirements](../PRD.md)
- [Deployment runbook](../../DEPLOY.md)
- [Design system](../design-system/design-system.md)
- [Android packaging](../ANDROID_PACKAGING.md)
- [Watcha OAuth integration](../integrations/watcha/oauth2.md)
- [Implementation plans and audits](../plans/)
