import { afterEach, beforeEach, expect, test } from "bun:test";
import type { ModelProviderId } from "@/lib/provider-order";
import { createModelRunner } from "./model-runner";
import { geminiModel } from "./provider-config";

const keys = ["GEMINI_API_KEY", "GEMINI_MODEL", "AI_PROVIDER_BASE_URL", "AI_PROVIDER_API_KEY", "AI_PROVIDER_MODEL"] as const;
const previous = new Map(keys.map(key => [key, process.env[key]]));

beforeEach(() => {
  process.env.GEMINI_API_KEY = "fixture-gemini";
  delete process.env.GEMINI_MODEL;
  process.env.AI_PROVIDER_BASE_URL = "https://model.example.test/v1";
  process.env.AI_PROVIDER_API_KEY = "fixture-byok";
  process.env.AI_PROVIDER_MODEL = "fixture-byok-model";
});

afterEach(() => {
  for (const [key, value] of previous) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

test("首选失败后切换，并在同一次分析后续阶段继续使用备用模型", async () => {
  const run = createModelRunner(["byok", "gemini"], new AbortController().signal);
  const calls: Array<ModelProviderId | undefined> = [];
  const call = async (_signal: AbortSignal, provider?: ModelProviderId) => {
    calls.push(provider);
    if (provider === "byok") throw new Error("stream failed");
    return "fallback output";
  };
  expect(await run(call)).toBe("fallback output");
  expect(await run(call)).toBe("fallback output");
  expect(calls).toEqual(["byok", "gemini", "gemini"]);
});

test("未配置的 Gemini 不使用 OpenAI 兼容密钥，未自定义顺序保留旧入口", async () => {
  delete process.env.GEMINI_API_KEY;
  const signal = new AbortController().signal;
  expect(await createModelRunner(["gemini", "byok"], signal)(async (_signal, provider) => String(provider))).toBe("byok");
  expect(await createModelRunner(null, signal)(async (_signal, provider) => String(provider))).toBe("undefined");
});

test("取消或超出总时限时不再调用备用渠道", async () => {
  const deadline = new AbortController();
  const calls: Array<ModelProviderId | undefined> = [];
  const result = createModelRunner(["gemini", "byok"], deadline.signal)(async (_signal, provider) => {
    calls.push(provider);
    return new Promise(() => {});
  });
  deadline.abort(new DOMException("cancelled", "AbortError"));
  await expect(result).rejects.toHaveProperty("name", "AbortError");
  expect(calls).toEqual(["gemini"]);
});

test("自定义渠道时 Gemini 与 BYOK 模型分别选择", () => {
  expect(geminiModel(true)).toBe("gemini-2.5-flash");
  expect(geminiModel(false)).toBe("fixture-byok-model");
  process.env.GEMINI_MODEL = "gemini-custom";
  expect(geminiModel(true)).toBe("gemini-custom");
});
