/**
 * 进程内 TTL 缓存。
 *
 * 只用于「读多写少、短时间内的旧值可以接受」的数据（会员快照、第三方余额）。
 * 键空间要有上限：serverless 实例会存活一段时间，无上限的 Map 会随用户数增长。
 */

export interface TtlCacheOptions {
  ttlMs: number;
  maxEntries?: number;
  now?: () => number;
}

export interface TtlCache<T> {
  read: (key: string) => T | undefined;
  write: (key: string, value: T, ttlMs?: number) => void;
  drop: (key: string) => void;
  clear: () => void;
  readonly size: number;
}

export function createTtlCache<T>(options: TtlCacheOptions): TtlCache<T> {
  const now = options.now ?? Date.now;
  const maxEntries = options.maxEntries ?? 200;
  const store = new Map<string, { value: T; expiresAt: number }>();

  return {
    read(key) {
      const hit = store.get(key);
      if (!hit) return undefined;
      if (hit.expiresAt <= now()) {
        store.delete(key);
        return undefined;
      }
      return hit.value;
    },
    write(key, value, ttlMs = options.ttlMs) {
      if (!store.has(key) && store.size >= maxEntries) {
        const oldest = store.keys().next();
        if (!oldest.done) store.delete(oldest.value);
      }
      store.set(key, { value, expiresAt: now() + ttlMs });
    },
    drop(key) {
      store.delete(key);
    },
    clear() {
      store.clear();
    },
    get size() {
      return store.size;
    },
  };
}
