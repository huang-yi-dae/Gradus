import * as Sentry from "@sentry/nextjs";

/**
 * Next.js 服务端启动入口：按运行时加载对应的 Sentry 配置。
 * 文件必须放在 src/ 下（与 app/ 同级），放在别处生产构建不会加载。
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    await import("./sentry.server.config");
  }
  if (process.env.NEXT_RUNTIME === "edge") {
    await import("./sentry.edge.config");
  }
}

/** Next.js 捕获服务端错误时回调；Sentry 官方实现负责补全请求与路由上下文。 */
export const onRequestError = Sentry.captureRequestError;
