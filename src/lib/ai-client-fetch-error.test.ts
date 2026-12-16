import { afterEach, expect, mock, test } from "bun:test";
import { appAi } from "./ai-client";

const originalFetch = globalThis.fetch;
const envKeys = ["AI_PROVIDER_MODE", "AI_PROVIDER_BASE_URL", "AI_PROVIDER_API_KEY", "AI_PROVIDER_MODEL"] as const;
const originalEnv = Object.fromEntries(envKeys.map((key) => [key, process.env[key]]));

afterEach(() => {
  globalThis.fetch = originalFetch;
  for (const key of envKeys) {
    const value = originalEnv[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  mock.restore();
});

test("BYOK fetch 失败保留主机、模型和底层错误码", async () => {
  process.env.AI_PROVIDER_MODE = "byok";
  process.env.AI_PROVIDER_BASE_URL = "https://provider.example/v1";
  process.env.AI_PROVIDER_API_KEY = "fixture-key";
  process.env.AI_PROVIDER_MODEL = "fixture-model";
  const cause = Object.assign(new Error("socket reset"), { code: "ECONNRESET" });
  globalThis.fetch = mock(async () => { throw new TypeError("fetch failed", { cause }); }) as unknown as typeof fetch;

  await expect(appAi.chat({ messages: [{ role: "user", content: "hello" }], stream: false })).rejects.toThrow(
    "AI provider fetch failed host=provider.example model=fixture-model code=ECONNRESET",
  );
});
