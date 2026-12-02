import { z } from "zod";

export const SEARCH_PROVIDER_IDS = ["doubao", "yuanbao", "bocha", "tavily", "serpapi", "brave"] as const;
export const MODEL_PROVIDER_IDS = ["gemini", "byok"] as const;

export type SearchProviderId = typeof SEARCH_PROVIDER_IDS[number];
export type ModelProviderId = typeof MODEL_PROVIDER_IDS[number];

export const searchOrderSchema = z.array(z.enum(SEARCH_PROVIDER_IDS))
  .length(SEARCH_PROVIDER_IDS.length).refine(order => new Set(order).size === order.length);
export const modelOrderSchema = z.array(z.enum(MODEL_PROVIDER_IDS))
  .length(MODEL_PROVIDER_IDS.length).refine(order => new Set(order).size === order.length);

export const providerOrderUpdateSchema = z.discriminatedUnion("scope", [
  z.object({ scope: z.literal("search"), order: searchOrderSchema.nullable() }).strict(),
  z.object({ scope: z.literal("models"), order: modelOrderSchema.nullable() }).strict(),
]);

export type ProviderOrderUpdate = z.infer<typeof providerOrderUpdateSchema>;

export interface ProviderOrderView {
  search: { order: SearchProviderId[]; configured: SearchProviderId[]; custom: boolean };
  models: { order: ModelProviderId[]; configured: ModelProviderId[]; custom: boolean };
}
