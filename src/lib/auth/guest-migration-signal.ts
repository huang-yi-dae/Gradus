"use client";

// 登录/注册成功后，通知全局的游客迁移提示去查一次待迁移的游客账号。
// 与 auth-shim 里的 openAuthHandler 同一套思路：组件层不直接互相引用。
const listeners = new Set<() => void>();

export function onGuestMigrationCheck(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function requestGuestMigrationCheck(): void {
  for (const listener of listeners) listener();
}