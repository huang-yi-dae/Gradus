import { createHash } from "node:crypto";
import type { SubtaskWithTask } from "@/lib/api/tasks";
import { calendarRange, shiftCalendarDay } from "./calendar-model";

const encoder = new TextEncoder();

function foldLine(line: string): string {
  let output = "";
  let bytes = 0;
  for (const character of line) {
    const size = encoder.encode(character).byteLength;
    if (bytes + size > 75) {
      output += "\r\n ";
      bytes = 1;
    }
    output += character;
    bytes += size;
  }
  return output;
}

function icsText(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/\r\n|\n|\r/g, "\\n")
    .replace(/[,;]/g, "\\$&").replace(/[\x00-\x08\x0B-\x1F\x7F]/g, "");
}

export function buildCalendarIcs(rows: SubtaskWithTask[], now = new Date()): string {
  const day = (value: string) => value.replaceAll("-", "");
  const stamp = now.toISOString().replace(/[-:]|\.\d{3}/g, "");
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Gradus//Learning Schedule//EN", "CALSCALE:GREGORIAN"];
  for (const row of rows) {
    const range = calendarRange(row);
    if (!range) continue;
    const exclusiveEnd = shiftCalendarDay(range.end, 1);
    if (!exclusiveEnd) continue;
    const uid = createHash("sha256").update(row.id).digest("hex") + "@gradus";
    lines.push("BEGIN:VEVENT", `UID:${uid}`, `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${day(range.start)}`, `DTEND;VALUE=DATE:${day(exclusiveEnd)}`,
      `SUMMARY:${icsText(row.title)}`, "END:VEVENT");
  }
  return lines.concat("END:VCALENDAR").map(foldLine).join("\r\n") + "\r\n";
}
