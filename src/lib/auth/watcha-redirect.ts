/**
 * 观猹 OAuth 回调地址。
 *
 * 观猹后台登记的是固定回调，`*.vercel.app` 预览域名不再作为回调地址：
 * 生产环境统一收敛到正式站点 https://gradus.dpdns.org；本地开发仍用请求
 * 自身的 origin，方便 localhost 联调（观猹后台另需登记本地地址）。
 */
export const WATCHA_CALLBACK_PATH = "/api/auth/oauth/watcha/callback";

/** 观猹后台登记过的正式站点。 */
export const GRADUS_CANONICAL_ORIGIN = "https://gradus.dpdns.org";

/** 旧 Vercel 域名（含预览域名）一律换回正式站点，只保留路径。 */
function withoutLegacyHost(raw: string): string {
  try {
    const url = new URL(raw);
    if (url.hostname === "vercel.app" || url.hostname.endsWith(".vercel.app")) {
      return `${GRADUS_CANONICAL_ORIGIN}${url.pathname}`;
    }
    return `${url.origin}${url.pathname}`;
  } catch {
    return raw;
  }
}

/**
 * @param requestOrigin 当前请求的 origin（`request.nextUrl.origin`）。
 *   仅在未配置 `WATCHA_REDIRECT_URI` 且处于开发环境时才会被使用。
 */
export function watchaRedirectUri(requestOrigin: string): string {
  const configured = process.env.WATCHA_REDIRECT_URI?.trim();
  if (configured) return withoutLegacyHost(configured);
  if (process.env.NODE_ENV !== "production") {
    return `${requestOrigin}${WATCHA_CALLBACK_PATH}`;
  }
  return `${GRADUS_CANONICAL_ORIGIN}${WATCHA_CALLBACK_PATH}`;
}