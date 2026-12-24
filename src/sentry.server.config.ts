import * as Sentry from "@sentry/nextjs";

/**
 * Node.js 运行时的 Sentry 初始化。
 * DSN 只从 NEXT_PUBLIC_SENTRY_DSN 读取，留空时完全不上报——本地和未配置的部署不会产生无效请求。
 * 错误全量上报（不设 sampleRate）；性能追踪采样 10%（tracesSampleRate: 0.1）。
 * 不启用 Session Replay 与 Feedback：不收集用户操作回放，也不改动界面。
 */
const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

if (dsn) {
  Sentry.init({
    dsn,
    enabled: process.env.NODE_ENV === "production",
    tracesSampleRate: 0.1,
    ignoreErrors: ["The destination stream closed early."],
    // Sentry v11 默认 sendDefaultPii 关闭：不附带 IP、Cookie 等个人信息。
  });
}
