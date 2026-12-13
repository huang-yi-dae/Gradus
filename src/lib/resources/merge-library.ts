import { sql } from "drizzle-orm";
import type { AccountTx } from "@/lib/auth/account-code";

// 只在账号合并或用户确认迁移时调用，源账号随后在同一事务中删除。
export async function mergeLibrary(tx: AccountTx, from: string, to: string) {
  await tx.execute(sql`
    INSERT INTO learning_resources AS dst
      (user_id, url, title, platform, kind, first_verified_at, last_verified_at, checked_at, usable, hits, rating, check_status)
    SELECT ${to}, url, title, platform, kind, first_verified_at, last_verified_at, checked_at, usable, hits, rating, check_status
    FROM learning_resources WHERE user_id = ${from}
    ON CONFLICT (user_id, url) DO UPDATE SET
      hits = dst.hits + excluded.hits,
      rating = coalesce(dst.rating, excluded.rating),
      check_status = CASE WHEN excluded.checked_at > dst.checked_at THEN excluded.check_status ELSE dst.check_status END,
      first_verified_at = least(dst.first_verified_at, excluded.first_verified_at),
      last_verified_at = greatest(dst.last_verified_at, excluded.last_verified_at),
      checked_at = greatest(dst.checked_at, excluded.checked_at),
      title = CASE WHEN excluded.last_verified_at > dst.last_verified_at THEN excluded.title ELSE dst.title END,
      kind = CASE WHEN excluded.last_verified_at > dst.last_verified_at THEN excluded.kind ELSE dst.kind END,
      usable = CASE WHEN excluded.checked_at > dst.checked_at THEN excluded.usable ELSE dst.usable END
  `);
}
