import { createHash, createHmac } from "node:crypto";
import type { SearchProviderResult } from "@/lib/search-providers";
import { filterToWhitelist } from "./result-filter";
import { SearchProviderError } from "./search-provider-error";

const HOST = "wsa.tencentcloudapi.com";
const ACTION = "SearchPro";
const VERSION = "2025-05-08";
const ALGORITHM = "TC3-HMAC-SHA256";
const SIGNED_HEADERS = "content-type;host";

interface SearchRequest {
  Query: string;
  Mode: number;
  Cnt: number;
  Site?: string;
}

function credentials() {
  const id = process.env.YuanBao_Search_SecretId?.trim();
  const secret = process.env.YuanBao_Search_SecretKey?.trim();
  return id && secret ? { id, secret } : null;
}

export const yuanbaoConfigured = () => credentials() !== null;

function hash(text: string) {
  return createHash("sha256").update(text).digest("hex");
}

function hmac(key: string | Buffer, text: string) {
  return createHmac("sha256", key).update(text).digest();
}

export function buildYuanBaoRequest(payload: SearchRequest, timestamp: number) {
  const keys = credentials();
  if (!keys) throw new Error("YuanBao Search credentials are incomplete");
  const body = JSON.stringify(payload);
  const date = new Date(timestamp * 1000).toISOString().slice(0, 10);
  const scope = `${date}/wsa/tc3_request`;
  const canonical = ["POST", "/", "", `content-type:application/json\nhost:${HOST}\n`, SIGNED_HEADERS, hash(body)].join("\n");
  const text = [ALGORITHM, String(timestamp), scope, hash(canonical)].join("\n");
  const signingKey = hmac(hmac(hmac("TC3" + keys.secret, date), "wsa"), "tc3_request");
  const signature = hmac(signingKey, text).toString("hex");
  return {
    headers: {
      "Content-Type": "application/json",
      "X-TC-Action": ACTION,
      "X-TC-Version": VERSION,
      "X-TC-Timestamp": String(timestamp),
      Authorization: `${ALGORITHM} Credential=${keys.id}/${scope}, SignedHeaders=${SIGNED_HEADERS}, Signature=${signature}`,
    },
    body,
  };
}

function parsePage(raw: unknown): SearchProviderResult[] {
  if (typeof raw !== "string") return [];
  try {
    const page = JSON.parse(raw) as { title?: unknown; url?: unknown; passage?: unknown; content?: unknown } | null;
    if (typeof page?.title !== "string" || !page.title.trim() || typeof page.url !== "string" || !page.url.trim())
      return [];
    const url = new URL(page.url.trim());
    if ((url.protocol !== "https:" && url.protocol !== "http:") || url.username || url.password) return [];
    const summary = typeof page.passage === "string" ? page.passage.trim() : "";
    const content = summary || (typeof page.content === "string" ? page.content.trim() : "");
    return [{ title: page.title.trim(), url: page.url.trim(), ...(content ? { content } : {}) }];
  } catch {
    return [];
  }
}

export async function searchYuanBao(query: string, includeDomains: string[], maxResults: number): Promise<SearchProviderResult[]> {
  if (!yuanbaoConfigured() || !Number.isFinite(maxResults) || maxResults < 1) return [];
  const cnt = [10, 20, 30, 40, 50].find((count) => count >= maxResults) ?? 50;
  const payload: SearchRequest = { Query: query, Mode: 2, Cnt: cnt };
  if (includeDomains.length === 1) payload.Site = includeDomains[0];
  const signed = buildYuanBaoRequest(payload, Math.floor(Date.now() / 1000));
  const response = await fetch(`https://${HOST}/`, {
    method: "POST", ...signed, signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new SearchProviderError("yuanbao", response.status);
  const body = await response.json() as { Response?: { Pages?: unknown; Error?: { Code?: unknown } } } | null;
  if (body?.Response?.Error) {
    const { Code } = body.Response.Error;
    throw new SearchProviderError("yuanbao",
      typeof Code === "string" && /^RequestLimitExceeded(?:\.|$)/.test(Code) ? 429 : 502);
  }
  const pages = body?.Response?.Pages;
  const results = Array.isArray(pages) ? pages.flatMap(parsePage) : [];
  return (includeDomains.length ? filterToWhitelist(results, includeDomains) : results).slice(0, maxResults);
}
