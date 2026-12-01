export class SearchProviderError extends Error {
  constructor(readonly provider: string, readonly status: number) {
    super(`${provider} returned HTTP ${status}`);
  }
}
