import { type NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { collectSearchResources, listLearningResources, rateLibraryResource } from "@/lib/resources/learning-library";
import { validateResources } from "@/lib/resource-validator";
import { catalogEntry } from "@/lib/resources/course-catalog";
import { publishedCourses } from "@/lib/resources/course-reviews";
import { courseCandidate } from "@/lib/resources/course-search";
import { verifiedForLibrary } from "@/lib/resources/library-candidates";
import { recheckLibraryEntry } from "@/lib/resources/resource-recheck";
import { isResourceRating } from "@/lib/resources/resource-rating";
import { enforceRateLimit } from "@/lib/rate-limit";

export async function GET(request: NextRequest) {
  const auth = await requireAuth(request);
  if (!auth.ok) return auth.response;

  const query = request.nextUrl.searchParams.get("q")?.trim() ?? "";
  const offset = Number(request.nextUrl.searchParams.get("offset") ?? "0");
  if (query.length > 100 || !Number.isSafeInteger(offset) || offset < 0 || offset > 1_000_000) {
    return NextResponse.json({ error: "检索条件或分页位置无效" }, { status: 400 });
  }
  try {
    if (request.nextUrl.searchParams.get("catalog") === "1") {
      return NextResponse.json(await publishedCourses(), { headers: { "Cache-Control": "private, no-store" } });
    }
    return NextResponse.json(await listLearningResources(auth.userId, query, offset), {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch {
    return NextResponse.json({ error: "暂时无法读取学习资源库" }, { status: 503 });
  }
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAuth(request);
  if (!auth.ok) return auth.response;
  const limited = enforceRateLimit(`library:rating:${auth.userId}`, 60, 60_000);
  if (limited) return limited;
  const body = await request.json().catch(() => null);
  if (typeof body?.url !== "string" || body.url.length > 2000 || (body.rating !== null && !isResourceRating(body.rating))) {
    return NextResponse.json({ error: "无效的资源评价" }, { status: 400 });
  }
  const result = await rateLibraryResource(auth.userId, body.url, body.rating);
  return result ? NextResponse.json(result) : NextResponse.json({ error: "资源不存在" }, { status: 404 });
}

export async function POST(request: NextRequest) {
  const auth = await requireAuth(request);
  if (!auth.ok) return auth.response;
  const limited = enforceRateLimit(`library:recheck:${auth.userId}`, 10, 60_000);
  if (limited) return limited;
  const body = await request.json().catch(() => null);
  if (typeof body?.url !== "string" || body.url.length > 2000) {
    return NextResponse.json({ error: "无效的资源地址" }, { status: 400 });
  }
  try {
    if (body.action !== undefined) {
      const entry = body.action === "addCourse" && (catalogEntry(body.url) ?? (await publishedCourses(body.url))[0]);
      if (!entry) return NextResponse.json({ error: "请选择精选课程中的条目" }, { status: 400 });
      const [item] = await validateResources([courseCandidate(entry)]);
      if (!entry.refs.length && (item.url_status === "redirect" || !(await publishedCourses(body.url)).length)) {
        return NextResponse.json({ error: "课程已撤下或原址不可用。" }, { status: 422 });
      }
      await collectSearchResources(auth.userId, [item], "manual");
      if (!verifiedForLibrary(item)) {
        return NextResponse.json({ error: "暂时无法确认学习资料可用，请稍后重试或选择其他课程。" }, { status: 422 });
      }
      return NextResponse.json({ saved: true });
    }
    const result = await recheckLibraryEntry(auth.userId, body.url);
    if (result === null) return NextResponse.json({ error: "资源不存在" }, { status: 404 });
    if (!result) return NextResponse.json({ error: "记录已更新，请刷新" }, { status: 409 });
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: "暂时无法复检" }, { status: 503 });
  }
}
