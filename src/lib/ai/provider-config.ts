import { MODEL_PROVIDER_IDS, type ModelProviderId } from "@/lib/provider-order";

export const GEMINI_DEFAULT_MODEL = "gemini-2.5-flash";
export const PROVIDER_NOT_CONFIGURED_MESSAGE =
  "AI 服务尚未配置：请设置 GEMINI_API_KEY，或配置 OpenAI 兼容端点的 URL、密钥和模型。";

export function byokConfigured(): boolean {
  return Boolean(process.env.AI_PROVIDER_BASE_URL && process.env.AI_PROVIDER_API_KEY);
}

export function configuredModelProviders(): ModelProviderId[] {
  return MODEL_PROVIDER_IDS.filter(provider => provider === "gemini"
    ? Boolean(process.env.GEMINI_API_KEY?.trim())
    : byokConfigured() && Boolean(process.env.AI_PROVIDER_MODEL?.trim()));
}

export function defaultModelOrder(): ModelProviderId[] {
  const mode = process.env.AI_PROVIDER_MODE?.trim().toLowerCase();
  const byokFirst = mode !== "gemini" && byokConfigured() &&
    (mode === "byok" || !process.env.GEMINI_API_KEY);
  return byokFirst ? ["byok", "gemini"] : ["gemini", "byok"];
}

export function geminiModel(explicitProvider: boolean): string {
  const sharedModel = !explicitProvider || !byokConfigured() ? process.env.AI_PROVIDER_MODEL : undefined;
  return process.env.GEMINI_MODEL?.trim() || sharedModel || GEMINI_DEFAULT_MODEL;
}
