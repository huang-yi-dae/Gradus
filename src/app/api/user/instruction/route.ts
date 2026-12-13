import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { parseUserInstruction } from "@/lib/ai/user-instruction";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { users } from "@/lib/db/schema";

function view(instruction: string, updatedAt: Date, useLearningHistory: boolean) {
  return NextResponse.json({ instruction, updatedAt: updatedAt.toISOString(), useLearningHistory }, {
    headers: { "Cache-Control": "private, no-store" },
  });
}

export async function GET(request: Request) {
  const auth = await requireAuth(request);
  if (!auth.ok) return auth.response;
  return view(auth.user.planningInstruction ?? "", auth.user.updatedAt, auth.user.useLearningHistory);
}

export async function PATCH(request: Request) {
  const auth = await requireAuth(request);
  if (!auth.ok) return auth.response;
  const body = await request.json().catch(() => null) as { instruction?: unknown } | null;
  const parsed = parseUserInstruction(body?.instruction);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  try {
    const [saved] = await db.update(users)
      .set({ planningInstruction: parsed.value, updatedAt: new Date() })
      .where(eq(users.id, auth.userId))
      .returning({ instruction: users.planningInstruction, updatedAt: users.updatedAt, useLearningHistory: users.useLearningHistory });
    if (!saved) return NextResponse.json({ error: "账号不存在。" }, { status: 404 });
    return view(saved.instruction, saved.updatedAt, saved.useLearningHistory);
  } catch {
    return NextResponse.json({ error: "保存规划 instruction 暂时失败。" }, { status: 503 });
  }
}
