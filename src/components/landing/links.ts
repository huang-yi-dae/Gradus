// ─── Landing 共用链接常量 ──────────────────────────────────────────────
// 落地页里所有「进产品」的入口都指向 /app（App 外壳在 src/app/app/page.tsx）；
// 外链仓库地址出自《品牌与产品设计说明》§2.3，替换正式仓库只需改这一处。

/** 产品应用入口：落地页 → /app */
export const APP_URL = "/app";

export function appViewUrl(view: "plans" | "timeline"): string {
  return `${APP_URL}?view=${view}`;
}

/** GitHub 仓库 */
export const REPO_URL = "https://github.com/huang-yi-dae/Gradus";

/** GitHub 主页（联系人入口，不进仓库子路径） */
export const GITHUB_PROFILE_URL = "https://github.com/huang-yi-dae";

/** 反馈邮箱 */
export const CONTACT_EMAIL = "2014596548@qq.com";

/** 飞书反馈群二维码（public/ 下的静态资源；飞书侧二维码 7 天有效，过期以邮箱兜底） */
export const FEISHU_GROUP_QR: string | null = "/feishu-group-qr.png";

/** 飞书账号：暂不提供，反馈走群二维码与邮箱 */
export const FEISHU_ACCOUNT: string | null = null;

/** 部署文档（Vercel / Docker / 自托管） */
export const DEPLOY_URL = `${REPO_URL}/blob/main/DEPLOY.md`;

/** 仓库地址的展示文案 */
export const REPO_LABEL = REPO_URL.replace("https://", "");

/** What's New 深色卡「复制部署命令」写入剪贴板的内容 */
export const DEPLOY_COMMAND =
  `git clone ${REPO_URL}.git && cd Gradus && bun install && bun run db:migrate && bun run dev`;
