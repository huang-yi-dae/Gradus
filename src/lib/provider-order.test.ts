import { expect, test } from "bun:test";
import { providerOrderUpdateSchema, SEARCH_PROVIDER_IDS } from "./provider-order";

test("调用顺序必须完整、唯一且只能包含对应的供应商 ID", () => {
  const parse = (order: unknown) => providerOrderUpdateSchema.safeParse({ scope: "search", order }).success;
  expect(parse([...SEARCH_PROVIDER_IDS].reverse())).toBe(true);
  expect(parse(null)).toBe(true);
  expect(parse(["bocha"])).toBe(false);
  expect(parse(["unknown", ...SEARCH_PROVIDER_IDS.slice(1)])).toBe(false);
  expect(parse(["bocha", ...SEARCH_PROVIDER_IDS.slice(1)])).toBe(false);
  expect(providerOrderUpdateSchema.safeParse({ scope: "models", order: ["byok", "gemini"], apiKey: "ignored" }).success).toBe(false);
});
