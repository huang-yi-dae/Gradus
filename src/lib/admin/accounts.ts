import { z } from "zod";

/**
 * 管理员账号操作的入参约束（纯函数、可单测）。
 * 密码上限 72 是 bcrypt 的输入截断长度，超过部分会被静默丢弃，因此在入口拦掉。
 */

export const MEMBERSHIP_TIERS = ["free", "pro", "premium"] as const;

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 72;

export const createAccountSchema = z.object({
  email: z.string().trim().min(3, "邮箱不能为空").max(256, "邮箱过长").email("邮箱格式不正确"),
  password: z
    .string()
    .min(PASSWORD_MIN, `密码至少 ${PASSWORD_MIN} 位`)
    .max(PASSWORD_MAX, `密码最多 ${PASSWORD_MAX} 位`),
  name: z.string().trim().max(64, "昵称最多 64 字").optional(),
  membershipTier: z.enum(MEMBERSHIP_TIERS).default("free"),
  membershipDays: z.number().int().min(0).max(3650).default(0),
  credits: z.number().int().min(0).max(100000).default(0),
});

export const accountActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("reset_password"),
    password: z
      .string()
      .min(PASSWORD_MIN, `密码至少 ${PASSWORD_MIN} 位`)
      .max(PASSWORD_MAX, `密码最多 ${PASSWORD_MAX} 位`),
  }),
  z.object({
    action: z.literal("ban"),
    reason: z.string().trim().max(200, "停用原因最多 200 字").optional(),
  }),
  z.object({ action: z.literal("unban") }),
  z.object({
    action: z.literal("membership"),
    tier: z.enum(MEMBERSHIP_TIERS),
    days: z.number().int().min(0).max(3650),
  }),
  z.object({
    action: z.literal("credits"),
    amount: z.number().int().min(1, "补充次数至少为 1").max(100000),
  }),
]);

export type CreateAccountInputParsed = z.infer<typeof createAccountSchema>;
export type AccountActionParsed = z.infer<typeof accountActionSchema>;

/** 把 zod 的失败结果压成一句可直接展示的中文提示。 */
export function firstIssueMessage(error: z.ZodError): string {
  const issue = error.issues[0];
  if (!issue) return "参数不合法";
  const field = issue.path.join(".");
  return field ? `${field}：${issue.message}` : issue.message;
}
