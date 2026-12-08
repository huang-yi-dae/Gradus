import { describe, expect, it } from "bun:test";

import { buildCertificateCode, parseCertificateCode } from "./code";

const TASK_ID = "9f1c0a3e-77b2-4c3d-9e11-2b5c8d4e1f00";
const USER_ID = "9f1c0a3e-5b21-4c7b-9a44-0d1e2f3a4b5c";
const ISSUED_AT = new Date("2026-12-08T10:00:00+08:00");

describe("证书编号", () => {
  it("由任务 id 与用户 id 派生，同一份记录得到同一个编号", () => {
    const first = buildCertificateCode({ taskId: TASK_ID, userId: USER_ID, issuedAt: ISSUED_AT });
    const second = buildCertificateCode({ taskId: TASK_ID, userId: USER_ID, issuedAt: ISSUED_AT });

    expect(first).toBe("GRD-2026-9F1C0A-1F00-9F1C");
    expect(second).toBe(first);
  });

  it("解析出年份与三段前缀，大小写和首尾空格都不影响", () => {
    expect(parseCertificateCode("  grd-2026-9f1c0a-1f00-9f1c ")).toEqual({
      year: "2026",
      taskHead: "9F1C0A",
      taskTail: "1F00",
      ownerHead: "9F1C",
    });
  });

  it("演示数据里前半段相同的任务也不会撞号", () => {
    const heads = ["1a2b3c4d-1111-4aaa-8bbb-000000000001", "1a2b3c4d-3333-4aaa-8bbb-000000000003"];
    const codes = heads.map((taskId) => buildCertificateCode({ taskId, userId: USER_ID, issuedAt: ISSUED_AT }));

    expect(codes[0]).toBe("GRD-2026-1A2B3C-0001-9F1C");
    expect(codes[1]).toBe("GRD-2026-1A2B3C-0003-9F1C");
    expect(new Set(codes).size).toBe(2);
  });

  it("拒绝旧版随机编号、缺段和多余字符", () => {
    expect(parseCertificateCode("GRD-2026-SICGD")).toBeNull();
    expect(parseCertificateCode("GRD-2026-9F1C0A-1F00")).toBeNull();
    expect(parseCertificateCode("GRD-2026-9F1C0A-1F00-9F1C-EXTRA")).toBeNull();
    expect(parseCertificateCode("9F1C0A-1F00-9F1C")).toBeNull();
  });

  it("任务 id 里的分隔符不会挤占前缀长度", () => {
    const code = buildCertificateCode({ taskId: "ab-cd-ef-123456", userId: "zz-yy-xx-9999", issuedAt: ISSUED_AT });
    expect(code).toBe("GRD-2026-ABCDEF-3456-ZZYY");
    expect(parseCertificateCode(code)).not.toBeNull();
  });
});
