import * as Sentry from "@sentry/nextjs";

/**
 * 浏览器侧错误监控初始化（Next.js 15+ 的客户端入口，等价于旧的 sentry.client.config.ts）。
 * DSN 只从 NEXT_PUBLIC_SENTRY_DSN 读取，留空时不初始化，也不加载任何回放能力。
 */
const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

if (dsn) {
  Sentry.init({
    dsn,
    enabled: process.env.NODE_ENV === "production",
    tracesSampleRate: 0.1,
    // Sentry v11 默认不附带 IP、Cookie 等个人信息。
  });
}

// App Router 路由切换追踪，交给 Sentry 的官方实现。
export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
