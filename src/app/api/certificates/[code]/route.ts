import { NextRequest, NextResponse } from "next/server";
import { parseCertificateCode } from "@/lib/certificate/code";
import { findCertificateByCode } from "@/lib/db/queries/certificates";
import { enforceRateLimit } from "@/lib/rate-limit";

/** 证书编号反查：编号出现在结业证书上，谁拿到编号都能核对。 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const decoded = decodeURIComponent(code);
  const limited = enforceRateLimit(`certificates:lookup:${decoded}`, 30, 60_000);
  if (limited) return limited;

  const parts = parseCertificateCode(decoded);
  if (!parts) {
    return NextResponse.json({ code: "CERTIFICATE_CODE_INVALID", message: "证书编号格式不正确" }, { status: 400 });
  }

  try {
    const record = await findCertificateByCode(parts);
    if (!record) {
      return NextResponse.json(
        { code: "CERTIFICATE_NOT_FOUND", message: "没有找到这个证书编号" },
        { status: 404 }
      );
    }
    const completed = record.subtasks.filter((line) => line.completed).length;
    return NextResponse.json({
      code: "CERTIFICATE_OK",
      certificate: {
        code: decoded.toUpperCase(),
        issuedYear: parts.year,
        owner: { name: record.ownerName, email: record.ownerEmailMasked },
        task: {
          id: record.taskId,
          title: record.taskTitle,
          status: record.taskStatus,
          totalDays: record.totalDays,
          startDate: record.startDate,
          createdAt: record.createdAt,
        },
        progress: { completed, total: record.subtasks.length },
        subtasks: record.subtasks,
      },
    });
  } catch (err) {
    console.error("[api/certificates] lookup failed", err);
    return NextResponse.json({ code: "CERTIFICATE_LOOKUP_FAILED", message: "反查暂时失败，请稍后重试" }, { status: 500 });
  }
}
