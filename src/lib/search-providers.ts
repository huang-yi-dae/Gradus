import { filterToWhitelist } from "./search/result-filter";
import { SearchProviderError } from "./search/search-provider-error";
import { searchYuanBao, yuanbaoConfigured } from "./search/yuanbao-search";
import { SEARCH_PROVIDER_IDS, type SearchProviderId } from "./provider-order";
import { recordUsage } from "./usage-log";

export interface SearchUsageContext {
  userId?: string | null;
  route?: string;
}

export interface SearchProviderResult {
  title: string;
  url: string;
  content?: string;
}

interface SearchProvider {
  id: SearchProviderId;
  apiKey: () => string | undefined;
  search: (
    query: string,
    includeDomains: string[],
    maxResults: number,
  ) => Promise<SearchProviderResult[] | null>;
}

const SEARCH_TIMEOUT_MS = 8_000;
const RATE_LIMIT_COOLDOWN_MS = 10 * 60_000;
const unavailableUntil = new Map<string, number>();

export async function searchConfiguredProviders(
  query: string,
  includeDomains: string[],
  maxResults: number,
  order: readonly SearchProviderId[] = SEARCH_PROVIDER_IDS,
  context?: SearchUsageContext,
): Promise<SearchProviderResult[] | null> {
  for (const id of order) {
    const provider = providersById.get(id);
    if (!provider) continue;
    if (!provider.apiKey() || isUnavailable(provider.id)) continue;

    const startedAt = Date.now();
    const usageContext = { kind: "search" as const, userId: context?.userId, route: context?.route };
    try {
      const results = await provider.search(query, includeDomains, maxResults);
      const trustedResults = filterToWhitelist(results, includeDomains);
      if (trustedResults.length > 0) {
        recordUsage({
          context: usageContext,
          provider: provider.id,
          status: "ok",
          latencyMs: Date.now() - startedAt,
          resultCount: trustedResults.length,
        });
        console.info(`[search] provider=${provider.id} trusted_results=${trustedResults.length}`);
        return trustedResults;
      }
      recordUsage({
        context: usageContext,
        provider: provider.id,
        status: "empty",
        latencyMs: Date.now() - startedAt,
        resultCount: 0,
      });
    } catch (error) {
      if (error instanceof SearchProviderError && error.status === 429) {
        unavailableUntil.set(provider.id, Date.now() + RATE_LIMIT_COOLDOWN_MS);
      }
      recordUsage({
        context: usageContext,
        provider: provider.id,
        status: "error",
        errorCode: error instanceof SearchProviderError ? String(error.status) : "request_failed",
        latencyMs: Date.now() - startedAt,
      });
      console.warn(`[search:${provider.id}] unavailable; trying next provider`, error instanceof SearchProviderError ? { status: error.status } : undefined);
    }
  }

  return null;
}

export function configuredSearchProviders(): SearchProviderId[] {
  return SEARCH_PROVIDER_IDS.filter(id => Boolean(providersById.get(id)?.apiKey()));
}

function isUnavailable(providerId: string): boolean {
  const until = unavailableUntil.get(providerId);
  if (!until) return false;
  if (until > Date.now()) return true;
  unavailableUntil.delete(providerId);
  return false;
}

async function requestJson(
  provider: string,
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<unknown> {
  const response = await fetch(input, {
    ...init,
    signal: AbortSignal.timeout(SEARCH_TIMEOUT_MS),
  });
  if (!response.ok) throw new SearchProviderError(provider, response.status);
  return response.json();
}

const SEARCH_PROVIDERS: readonly SearchProvider[] = [
  {
    id: "doubao",
    apiKey: () => process.env.DOUBAO_API_KEY,
    async search(query, includeDomains, maxResults) {
      const body = (await requestJson(
        "doubao",
        "https://open.feedcoopapi.com/search_api/web_search",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${process.env.DOUBAO_API_KEY!}`,
          },
          body: JSON.stringify({
            Query: query,
            SearchType: "web",
            Count: maxResults,
            Filter: {
              NeedContent: false,
              NeedUrl: true,
              Sites: includeDomains.join(","),
              BlockHosts: "",
              AuthInfoLevel: 0,
            },
            NeedSummary: true,
            TimeRange: "",
            QueryControl: { QueryRewrite: false },
          }),
        },
      )) as {
        Result?: { WebResults?: Array<{ Title?: string; Url?: string; Summary?: string }> };
      };
      return toResults(
        body.Result?.WebResults?.map((result) => ({
          title: result.Title,
          url: result.Url,
          content: result.Summary,
        })),
      );
    },
  },
  { id: "yuanbao", apiKey: () => yuanbaoConfigured() ? "configured" : undefined, search: searchYuanBao },
  {
    id: "bocha",
    apiKey: () => process.env.BoCha_API_KEY?.trim(),
    async search(query, includeDomains, maxResults) {
      // Bocha returns web-wide results. Request a wider set before applying the domain whitelist.
      const body = (await requestJson("bocha", "https://api.bocha.cn/v1/web-search", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.BoCha_API_KEY!.trim()}`,
        },
        body: JSON.stringify({
          query,
          freshness: "noLimit",
          summary: true,
          count: Math.min(50, Math.max(10, Math.ceil(maxResults))),
        }),
      })) as {
        code?: number | string;
        data?: { webPages?: { value?: Array<{ name?: string; url?: string; summary?: string; snippet?: string }> } };
      } | null;

      if (body?.code !== undefined && Number(body.code) !== 200) {
        const status = Number(body.code);
        throw new SearchProviderError("bocha", status >= 400 && status <= 599 ? status : 502);
      }

      const pages = body?.data?.webPages?.value;
      if (!Array.isArray(pages)) return [];
      const results = pages.flatMap((page) => {
        if (typeof page?.name !== "string" || typeof page.url !== "string") return [];
        const title = page.name.trim();
        const url = page.url.trim();
        if (!title || !url) return [];
        const summary = typeof page.summary === "string" ? page.summary.trim() : "";
        const snippet = typeof page.snippet === "string" ? page.snippet.trim() : "";
        return [{ title, url, content: summary || snippet || undefined }];
      });
      return filterToWhitelist(results, includeDomains).slice(0, maxResults);
    },
  },
  {
    id: "tavily",
    apiKey: () => process.env.TAVILY_API_KEY,
    async search(query, includeDomains, maxResults) {
      const body = (await requestJson("tavily", "https://api.tavily.com/search", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.TAVILY_API_KEY!}`,
        },
        body: JSON.stringify({
          query,
          search_depth: "basic",
          include_domains: includeDomains,
          max_results: maxResults,
          include_answer: false,
          include_raw_content: false,
        }),
      })) as { results?: Array<{ title?: string; url?: string; content?: string }> };
      return toResults(body.results);
    },
  },
  {
    id: "serpapi",
    apiKey: () => process.env.SERPAPI_API_KEY,
    async search(query, _includeDomains, maxResults) {
      const params = new URLSearchParams({
        engine: "google",
        q: query,
        api_key: process.env.SERPAPI_API_KEY!,
        num: String(maxResults),
      });
      const body = (await requestJson(
        "serpapi",
        `https://serpapi.com/search?${params}`,
      )) as {
        organic_results?: Array<{ title?: string; link?: string; snippet?: string }>;
      };
      return toResults(
        body.organic_results?.map((result) => ({
          title: result.title,
          url: result.link,
          content: result.snippet,
        })),
      );
    },
  },
  {
    id: "brave",
    apiKey: () => process.env.BRAVE_SEARCH_API_KEY,
    async search(query, _includeDomains, maxResults) {
      const params = new URLSearchParams({ q: query, count: String(maxResults) });
      const body = (await requestJson(
        "brave",
        `https://api.search.brave.com/res/v1/web/search?${params}`,
        {
          headers: {
            Accept: "application/json",
            "X-Subscription-Token": process.env.BRAVE_SEARCH_API_KEY!,
          },
        },
      )) as {
        web?: { results?: Array<{ title?: string; url?: string; description?: string }> };
      };
      return toResults(body.web?.results);
    },
  },
];

const providersById = new Map(SEARCH_PROVIDERS.map(provider => [provider.id, provider]));

function toResults(
  items:
    | Array<{ title?: string; url?: string; content?: string; description?: string }>
    | undefined,
): SearchProviderResult[] {
  return (items ?? []).flatMap((item) =>
    item.title && item.url
      ? [{ title: item.title, url: item.url, content: item.content ?? item.description }]
      : [],
  );
}
