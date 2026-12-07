/**
 * 用量记录里的服务商推断。
 *
 * 模型来源的 id 只有 gemini / byok 两个，排名报表要按「模型供应商」看，
 * 所以这里把 id 和自建端点的域名都翻译成人能认的厂商名。
 */

const VENDOR_BY_PROVIDER: Record<string, string> = {
  gemini: "google",
  doubao: "bytedance",
  yuanbao: "tencent",
  bocha: "bocha",
  tavily: "tavily",
  serpapi: "serpapi",
  brave: "brave",
};

/** 自建端点没有统一的名字，只能从 BASE_URL 的域名猜服务商。 */
const VENDOR_BY_HOST: Array<[string, string]> = [
  ["deepseek", "deepseek"],
  ["openrouter", "openrouter"],
  ["openai.com", "openai"],
  ["dashscope", "alibaba"],
  ["aliyuncs", "alibaba"],
  ["bigmodel", "zhipu"],
  ["moonshot", "moonshot"],
  ["volces", "volcengine"],
  ["siliconflow", "siliconflow"],
  ["groq", "groq"],
  ["anthropic", "anthropic"],
];

export function resolveVendor(provider: string, baseUrl = process.env.AI_PROVIDER_BASE_URL): string {
  if (provider !== "byok") return VENDOR_BY_PROVIDER[provider] ?? provider;
  if (!baseUrl) return "openai-compatible";
  let host = baseUrl.trim().toLowerCase();
  try {
    host = new URL(host).hostname;
  } catch {
    // 配置里允许不带协议头，保底用原字符串匹配
  }
  const matched = VENDOR_BY_HOST.find(([needle]) => host.includes(needle));
  return matched ? matched[1] : host;
}
