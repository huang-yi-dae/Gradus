import { describe, expect, it } from "bun:test";

import {
  accountActionSchema,
  createAccountSchema,
  firstIssueMessage,
} from "./accounts";

describe("创建测试账号的入参约束", () => {
  it("接受最小合法输入并补默认值", () => {
    const parsed = createAccountSchema.parse({
      email: "test-01@example.com",
      password: "Gradus-test-2026",
    });
    expect(parsed.accountType).toBe("normal");
    expect(parsed.membershipTier).toBe("free");
    expect(parsed.membershipDays).toBe(0);
    expect(parsed.credits).toBe(0);
  });

  it("临时用户不需要邮箱和密码", () => {
    const parsed = createAccountSchema.safeParse({ accountType: "temp" });
    expect(parsed.success).toBe(true);
  });

  it("临时用户不接受会员等级和额度", () => {
    expect(
      createAccountSchema.safeParse({ accountType: "temp", membershipTier: "pro" }).success,
    ).toBe(false);
    expect(createAccountSchema.safeParse({ accountType: "temp", credits: 5 }).success).toBe(false);
  });

  it("普通用户必须给邮箱和密码", () => {
    expect(createAccountSchema.safeParse({ accountType: "normal" }).success).toBe(false);
    expect(createAccountSchema.safeParse({ accountType: "normal", email: "a@b.co" }).success).toBe(false);
  });

  it("拒绝不合法邮箱和过短密码", () => {
    const badEmail = createAccountSchema.safeParse({ email: "not-an-email", password: "12345678" });
    expect(badEmail.success).toBe(false);

    const shortPassword = createAccountSchema.safeParse({
      email: "test-01@example.com",
      password: "1234567",
    });
    expect(shortPassword.success).toBe(false);
  });

  it("密码上限按 bcrypt 的 72 字节截断，超出直接拒绝", () => {
    const tooLong = createAccountSchema.safeParse({
      email: "test-01@example.com",
      password: "a".repeat(73),
    });
    expect(tooLong.success).toBe(false);
  });

  it("会员等级只接受三档", () => {
    const parsed = createAccountSchema.safeParse({
      email: "test-01@example.com",
      password: "Gradus-test-2026",
      membershipTier: "vip",
    });
    expect(parsed.success).toBe(false);
  });
});

describe("账号处理动作", () => {
  it("重置密码要求至少 8 位", () => {
    expect(accountActionSchema.safeParse({ action: "reset_password", password: "short" }).success).toBe(false);
    expect(
      accountActionSchema.safeParse({ action: "reset_password", password: "long-enough-pass" }).success,
    ).toBe(true);
  });

  it("停用可以不带原因，恢复不需要参数", () => {
    expect(accountActionSchema.safeParse({ action: "ban" }).success).toBe(true);
    expect(accountActionSchema.safeParse({ action: "unban" }).success).toBe(true);
  });

  it("补次数必须为正整数", () => {
    expect(accountActionSchema.safeParse({ action: "credits", amount: 0 }).success).toBe(false);
    expect(accountActionSchema.safeParse({ action: "credits", amount: 2.5 }).success).toBe(false);
    expect(accountActionSchema.safeParse({ action: "credits", amount: 20 }).success).toBe(true);
  });
});

describe("错误提示", () => {
  it("把字段名与原因拼成一句中文", () => {
    const result = createAccountSchema.safeParse({ email: "x", password: "12345678" });
    if (result.success) throw new Error("应当失败");
    expect(firstIssueMessage(result.error)).toContain("email");
  });
});
