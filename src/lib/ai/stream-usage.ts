export interface AiStreamUsage {
  promptTokens: number;
  cachedTokens: number;
  completionTokens: number;
}

interface StreamUsageChunk {
  prompt_tokens?: number;
  prompt_cache_hit_tokens?: number;
  cached_tokens?: number;
  prompt_tokens_details?: { cached_tokens?: number | null } | null;
  completion_tokens?: number;
}

export interface AiStreamChunk {
  choices?: Array<{ delta?: { content?: string } }>;
  usage?: StreamUsageChunk | null;
}

function mergeUsage(previous: AiStreamUsage | null, chunk: StreamUsageChunk): AiStreamUsage {
  return {
    promptTokens: chunk.prompt_tokens ?? previous?.promptTokens ?? 0,
    cachedTokens: chunk.prompt_cache_hit_tokens
      ?? chunk.cached_tokens
      ?? chunk.prompt_tokens_details?.cached_tokens
      ?? previous?.cachedTokens
      ?? 0,
    completionTokens: chunk.completion_tokens ?? previous?.completionTokens ?? 0,
  };
}

/**
 * 消费一次模型流式响应：文本拼接，用量只保留最后一个累计值。
 * 调用方据此在调用结束时写一条用量记录，避免每个 SSE 片段都写库。
 */
export async function collectAiStream(
  stream: AsyncIterable<AiStreamChunk>,
  signal: AbortSignal,
): Promise<{ text: string; usage: AiStreamUsage | null }> {
  let text = "";
  let usage: AiStreamUsage | null = null;
  for await (const chunk of stream) {
    signal.throwIfAborted();
    text += chunk.choices?.[0]?.delta?.content ?? "";
    if (!chunk.usage) continue;
    usage = mergeUsage(usage, chunk.usage);
  }
  return { text, usage };
}
