import { eq } from "drizzle-orm";
import { modelOrderSchema, searchOrderSchema, type ProviderOrderUpdate } from "@/lib/provider-order";
import { db } from "../client";
import { providerRouting } from "../schema/provider-routing";

const ID = "global";

export async function readProviderOrder() {
  const [row] = await db.select().from(providerRouting).where(eq(providerRouting.id, ID));
  return {
    search: searchOrderSchema.safeParse(row?.searchOrder).data ?? null,
    models: modelOrderSchema.safeParse(row?.modelOrder).data ?? null,
  };
}

export async function writeProviderOrder(update: ProviderOrderUpdate) {
  const fields = update.scope === "search" ? { searchOrder: update.order } : { modelOrder: update.order };
  await db.insert(providerRouting).values({ id: ID, ...fields })
    .onConflictDoUpdate({ target: providerRouting.id, set: fields });
}

export async function readProviderOrderForAnalysis() {
  try {
    return await readProviderOrder();
  } catch (error) {
    const code = (error as { code?: string; cause?: { code?: string } } | null)?.cause?.code
      ?? (error as { code?: string } | null)?.code;
    if (code !== "42P01") console.warn("[provider-routing] using environment defaults");
    return { search: null, models: null };
  }
}
