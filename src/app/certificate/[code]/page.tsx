import type { Metadata } from "next";

import { parseCertificateCode } from "@/lib/certificate/code";
import { findCertificateByCode } from "@/lib/db/queries/certificates";
import { CertificateRecordView } from "@/components/certificate/certificate-record-view";

export const metadata: Metadata = {
  title: "证书核验",
  description: "用结业证书上的编号反查持证人、对应学习任务与任务详情。",
};

export default async function CertificatePage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const decoded = decodeURIComponent(code);
  const parts = parseCertificateCode(decoded);
  const record = parts ? await findCertificateByCode(parts).catch(() => null) : null;

  return <CertificateRecordView code={decoded} year={parts?.year ?? null} record={record} />;
}
