import type { SearchProviderResult } from "@/lib/search-providers";

export function filterToWhitelist(results: SearchProviderResult[] | null, includeDomains: string[]): SearchProviderResult[] {
  return (results ?? []).filter((result) => {
    try {
      const url = new URL(result.url);
      if ((url.protocol !== "https:" && url.protocol !== "http:") || url.username || url.password) return false;
      const hostname = url.hostname.replace(/^www\./, "");
      return includeDomains.some((domain) => hostname === domain || hostname.endsWith(`.${domain}`));
    } catch {
      return false;
    }
  });
}
