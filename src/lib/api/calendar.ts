"use client";

import { request } from "./request";

export async function downloadCalendar(): Promise<void> {
  const response = await request("/api/calendar/ics");
  if (!response.ok) throw new Error("暂时无法导出日历，请稍后重试。");
  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement("a");
  link.href = url;
  link.download = "gradus.ics";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
