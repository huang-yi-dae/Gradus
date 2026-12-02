import type { ModelProviderId } from "@/lib/provider-order";
import { aiTimeout, withAiRetry, withinAiDeadline } from "./call-policy";
import { configuredModelProviders, PROVIDER_NOT_CONFIGURED_MESSAGE } from "./provider-config";

const PREFERRED_PROVIDER_TIMEOUT_MS = 25_000;
type ModelCall = (signal: AbortSignal, provider?: ModelProviderId) => Promise<string>;

export function createModelRunner(order: ModelProviderId[] | null, deadline: AbortSignal) {
  if (!order) return (call: ModelCall) => withAiRetry(signal => call(signal), deadline);

  const configured = configuredModelProviders();
  const providers = order.filter(provider => configured.includes(provider));
  let first = 0;

  return async (call: ModelCall) => {
    const generate = async (signal: AbortSignal, provider: ModelProviderId) => {
      const output = await call(signal, provider);
      if (!output.trim()) throw new Error("AI provider returned no text");
      return output;
    };

    deadline.throwIfAborted();
    if (!providers.length) throw new Error(PROVIDER_NOT_CONFIGURED_MESSAGE);

    while (first < providers.length - 1) {
      const provider = providers[first];
      const attempt = aiTimeout(deadline, PREFERRED_PROVIDER_TIMEOUT_MS);
      try {
        return await withinAiDeadline(attempt.signal, () => generate(attempt.signal, provider));
      } catch {
        deadline.throwIfAborted();
        first += 1;
        console.warn(`[ai-routing] ${provider} unavailable; trying ${providers[first]}`);
      } finally {
        attempt.clear();
      }
    }

    const provider = providers[first];
    return withAiRetry(signal => generate(signal, provider), deadline);
  };
}
