import { expect, test } from "bun:test";
import { GET } from "./route";

test("无密钥配置及错误密钥失败，正确的 Bearer 密钥允许复检", async () => {
  const previous = process.env.CRON_SECRET;
  const url = "https://local.test/api/cron/resource-recheck";
  try {
    delete process.env.CRON_SECRET;
    expect((await GET(new Request(url))).status).toBe(500);
    process.env.CRON_SECRET = "test-cron-secret";
    expect((await GET(new Request(url))).status).toBe(401);
    expect((await GET(new Request(url, { headers: { authorization: "Bearer test-cron-secrft" } }))).status).toBe(401);
    if (process.env.GRADUS_PLANNING_INTEGRATION === "1") {
      const allowed = await GET(new Request(url, { headers: { authorization: "Bearer test-cron-secret" } }));
      expect(allowed.status).toBe(200);
      expect(await allowed.json()).toHaveProperty("checked");
    }
  } finally {
    if (previous === undefined) delete process.env.CRON_SECRET;
    else process.env.CRON_SECRET = previous;
  }
});
