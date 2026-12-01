import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { recheckDueResources } from "@/lib/resources/resource-recheck";

export const maxDuration = 60;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ error: "CRON_SECRET is not configured" }, { status: 500 });
  const expected = Buffer.from(`Bearer ${secret}`);
  const actual = Buffer.from(request.headers.get("authorization") ?? "");
  if (actual.length !== expected.length || !timingSafeEqual(expected, actual))
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  try {
    return NextResponse.json(await recheckDueResources());
  } catch {
    return NextResponse.json({ error: "resource recheck failed" }, { status: 503 });
  }
}
