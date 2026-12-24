import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";

const nextConfig: NextConfig = {
  // Use standalone mode only when explicitly requested in Docker/Container environments, not on Vercel
  ...(process.env.BUILD_STANDALONE === "true" && !process.env.VERCEL ? { output: "standalone" } : {}),
  experimental: {
    optimizePackageImports: ["lucide-react", "framer-motion", "@base-ui/react"],
  },
  images: {
    unoptimized: true,
  },
  async redirects() {
    return [
      // 历史页已并入首页「学习计划库」视图（决策 2），旧书签/外链永久跳转
      {
        source: "/history",
        destination: "/app?view=plans",
        permanent: true,
      },
      // 结业证书短链：/c/GRD-... 直接跳转公开证书详情页
      {
        source: "/c/:code",
        destination: "/certificate/:code",
        permanent: false,
      },
    ];
  },
  // RFC1918 LAN ranges + localhost for `next dev` HMR over Wi-Fi.
  allowedDevOrigins: [
    "*.e2b.app",
    "localhost",
    "127.0.0.1",
    "192.168.*.*",
    "10.*.*.*",
    "172.16.*.*",
    "172.17.*.*",
    "172.18.*.*",
    "172.19.*.*",
    "172.20.*.*",
    "172.21.*.*",
    "172.22.*.*",
    "172.23.*.*",
    "172.24.*.*",
    "172.25.*.*",
    "172.26.*.*",
    "172.27.*.*",
    "172.28.*.*",
    "172.29.*.*",
    "172.30.*.*",
    "172.31.*.*",
  ],
};

// 构建期把 source map 上传到 Sentry：只有提供 SENTRY_AUTH_TOKEN 时才真正上传，令牌绝不进仓库。
// org / project 用 Sentry 里的 slug（或数字 id），缺省时只上报事件、不传 source map。
export default withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: !process.env.CI,
});
