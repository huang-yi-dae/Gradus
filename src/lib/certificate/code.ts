/**
 * 结业证书编号：`GRD-<年份>-<任务头>-<任务尾>-<用户头>`。
 *
 * 编号要能反过来查到「哪个用户、哪个任务、任务详情」，所以不做随机串，
 * 而是由任务 id 与用户 id 派生：任务取前 6 位与后 4 位，用户取前 4 位，
 * 反查时拿这三段去库里做前缀 + 后缀匹配。加尾段是因为演示数据里的任务 id
 * 前半段完全相同（1a2b3c4d-…），只看头段会撞号。
 */

const TASK_HEAD_LEN = 6;
const TASK_TAIL_LEN = 4;
const OWNER_HEAD_LEN = 4;

const compact = (value: string) => value.replace(/[^0-9a-zA-Z]/g, "");

export interface CertificateCodeParts {
  year: string;
  taskHead: string;
  taskTail: string;
  ownerHead: string;
}

export interface CertificateCodeInput {
  taskId: string;
  userId: string;
  issuedAt?: Date;
}

export function buildCertificateCode({ taskId, userId, issuedAt = new Date() }: CertificateCodeInput): string {
  const year = String(issuedAt.getFullYear());
  const task = compact(taskId);
  const taskHead = task.slice(0, TASK_HEAD_LEN).toUpperCase();
  const taskTail = task.slice(-TASK_TAIL_LEN).toUpperCase();
  const ownerHead = compact(userId).slice(0, OWNER_HEAD_LEN).toUpperCase();
  return `GRD-${year}-${taskHead}-${taskTail}-${ownerHead}`;
}

const CODE_PATTERN = /^GRD-(\d{4})-([0-9A-Z]{6})-([0-9A-Z]{4})-([0-9A-Z]{4})$/i;

export function parseCertificateCode(code: string): CertificateCodeParts | null {
  const matched = CODE_PATTERN.exec(code.trim());
  if (!matched) return null;
  return {
    year: matched[1],
    taskHead: matched[2].toUpperCase(),
    taskTail: matched[3].toUpperCase(),
    ownerHead: matched[4].toUpperCase(),
  };
}
