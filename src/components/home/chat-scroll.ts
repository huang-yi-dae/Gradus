/** 把对话滚动容器定位到最新一条消息。 */
export function scrollChatToBottom(element: { scrollTop: number; scrollHeight: number } | null) {
  if (element) element.scrollTop = element.scrollHeight;
}
