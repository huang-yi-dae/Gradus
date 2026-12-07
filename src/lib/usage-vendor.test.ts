import { describe, expect, it } from "bun:test";

import { resolveVendor } from "./usage-vendor";

describe("resolveVendor", () => {
  it("模型和检索来源按内置映射翻译", () => {
    expect(resolveVendor("gemini")).toBe("google");
    expect(resolveVendor("doubao")).toBe("bytedance");
    expect(resolveVendor("yuanbao")).toBe("tencent");
  });

  it("自建端点从域名猜服务商", () => {
    expect(resolveVendor("byok", "https://api.deepseek.com/v1")).toBe("deepseek");
    expect(resolveVendor("byok", "https://dashscope.aliyuncs.com/compatible-mode/v1")).toBe("alibaba");
    expect(resolveVendor("byok", "api.moonshot.cn/v1")).toBe("moonshot");
  });

  it("认不出的域名原样保留，没配地址时给一个兜底值", () => {
    expect(resolveVendor("byok", "https://llm.internal.example.com/v1")).toBe("llm.internal.example.com");
    expect(resolveVendor("byok", undefined)).toBe("openai-compatible");
  });
});
