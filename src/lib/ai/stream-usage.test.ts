import { expect, test } from "bun:test";
import { collectAiStream } from "./stream-usage";

test("流式文本拼接，用量保留最后一个累计值", async () => {
  const stream = (async function* () {
    yield { choices: [{ delta: { content: "你好" } }], usage: { prompt_tokens: 10, completion_tokens: 1, cached_tokens: 2 } };
    yield { choices: [{ delta: { content: "，世界" } }], usage: { prompt_tokens: 10, completion_tokens: 3, cached_tokens: 4 } };
    yield { choices: [{ delta: { content: "！" } }], usage: { prompt_tokens: 10, completion_tokens: 5, prompt_cache_hit_tokens: 6 } };
  })();
  const result = await collectAiStream(stream, new AbortController().signal);
  expect(result).toEqual({
    text: "你好，世界！",
    usage: { promptTokens: 10, cachedTokens: 6, completionTokens: 5 },
  });
});

test("没有 usage 的流只返回文本", async () => {
  const stream = (async function* () {
    yield { choices: [{ delta: { content: "plain" } }] };
  })();
  expect(await collectAiStream(stream, new AbortController().signal)).toEqual({ text: "plain", usage: null });
});
