import { expect, test } from "bun:test";
import { scrollChatToBottom } from "./chat-scroll";

test("对话容器滚动到最新消息", () => {
  const container = { scrollTop: 0, scrollHeight: 420 };
  scrollChatToBottom(container);
  expect(container.scrollTop).toBe(420);
});

test("容器未挂载时不做任何事", () => {
  expect(() => scrollChatToBottom(null)).not.toThrow();
});
