import { afterEach, beforeEach, expect, mock, test } from "bun:test";
import { buildYuanBaoRequest, searchYuanBao, yuanbaoConfigured } from "./yuanbao-search";

const keys = ["YuanBao_Search_SecretId", "YuanBao_Search_SecretKey"] as const;
const previous = keys.map((key) => process.env[key]);
const realFetch = globalThis.fetch;

beforeEach(() => {
  process.env.YuanBao_Search_SecretId = "test-secret-id";
  process.env.YuanBao_Search_SecretKey = "test-secret-key";
});
afterEach(() => {
  for (const [index, key] of keys.entries()) {
    if (previous[index] === undefined) delete process.env[key];
    else process.env[key] = previous[index];
  }
  globalThis.fetch = realFetch;
});

test("固定时间及固定密钥生成 TC3-HMAC-SHA256 签名", () => {
  const request = buildYuanBaoRequest({ Query: "TypeScript", Mode: 2, Cnt: 10 }, 1551113065);
  expect(request.body).toBe('{"Query":"TypeScript","Mode":2,"Cnt":10}');
  expect(request.headers["X-TC-Timestamp"]).toBe("1551113065");
  expect(request.headers["X-TC-Action"]).toBe("SearchPro");
  expect(request.headers["X-TC-Version"]).toBe("2025-05-08");
  expect(request.headers.Authorization).toBe(
    "TC3-HMAC-SHA256 Credential=test-secret-id/2019-02-25/wsa/tc3_request, " +
    "SignedHeaders=content-type;host, " +
    "Signature=dbf7cc95464b56707e0bf9016d3bd9a8ef0142427284b45b11975089d2edb678",
  );
});

test("SecretId 与 SecretKey 必须成对，并且缺失时不发请求", async () => {
  delete process.env.YuanBao_Search_SecretKey;
  const request = mock();
  globalThis.fetch = request as unknown as typeof fetch;
  expect(yuanbaoConfigured()).toBe(false);
  expect(await searchYuanBao("TypeScript", [], 2)).toEqual([]);
  expect(request).not.toHaveBeenCalled();
});

test("逐条解析 Pages 并过滤域名，不发送不合法的多域名 Site", async () => {
  const good = JSON.stringify({ title: "TypeScript 文档", url: "https://www.typescriptlang.org/docs/", passage: "摘要" });
  const request = mock(async (_url: RequestInfo, init?: RequestInit) => {
    expect(JSON.parse(String(init?.body))).toEqual({ Query: "TypeScript", Mode: 2, Cnt: 10 });
    return Response.json({ Response: { Pages: [
      JSON.stringify({ title: "站外结果", url: "https://example.com" }), "{bad-json",
      JSON.stringify({ title: "无链接" }), 3, good,
    ] } });
  });
  globalThis.fetch = request as unknown as typeof fetch;
  expect(await searchYuanBao("TypeScript", ["typescriptlang.org", "mozilla.org"], 2)).toEqual([
    { title: "TypeScript 文档", url: "https://www.typescriptlang.org/docs/", content: "摘要" },
  ]);
});

test("业务错误和 HTTP 错误进入失败分支，错误内容不回显", async () => {
  const request = mock()
    .mockResolvedValueOnce(Response.json({ Response: { Error: { Code: "RequestLimitExceeded", Message: "sensitive response" } } }))
    .mockResolvedValueOnce(new Response("sensitive response", { status: 401 }))
    .mockResolvedValueOnce(new Response("sensitive response", { status: 503 }))
    .mockRejectedValueOnce(new DOMException("timeout", "TimeoutError"))
    .mockResolvedValueOnce(Response.json({ Response: {} }));
  globalThis.fetch = request as unknown as typeof fetch;
  for (const status of [429, 401, 503]) {
    await expect(searchYuanBao("TypeScript", ["typescriptlang.org"], 2)).rejects.toThrow(`HTTP ${status}`);
  }
  await expect(searchYuanBao("TypeScript", [], 2)).rejects.toHaveProperty("name", "TimeoutError");
  expect(await searchYuanBao("TypeScript", [], 2)).toEqual([]);
});
