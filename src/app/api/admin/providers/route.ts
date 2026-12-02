import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/admin";
import { configuredModelProviders, defaultModelOrder } from "@/lib/ai/provider-config";
import { readProviderOrder, writeProviderOrder } from "@/lib/db/queries/provider-routing";
import { providerOrderUpdateSchema, SEARCH_PROVIDER_IDS, type ProviderOrderView } from "@/lib/provider-order";
import { configuredSearchProviders } from "@/lib/search-providers";

const headers = { "Cache-Control": "private, no-store" };

async function orderView() {
  const settings = await readProviderOrder();
  return NextResponse.json<ProviderOrderView>({
    search: {
      order: settings.search ?? [...SEARCH_PROVIDER_IDS],
      configured: configuredSearchProviders(),
      custom: settings.search !== null,
    },
    models: {
      order: settings.models ?? defaultModelOrder(),
      configured: configuredModelProviders(),
      custom: settings.models !== null,
    },
  }, { headers });
}

export async function GET(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  try {
    return await orderView();
  } catch {
    return NextResponse.json({ error: "无法加载调用顺序，请检查数据库和迁移 0013。" }, { status: 503, headers });
  }
}

export async function PATCH(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const parsed = providerOrderUpdateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "请为所有来源各指定一个顺序位置。" }, { status: 400, headers });
  const update = parsed.data;
  if (update.scope === "models" && update.order && !configuredModelProviders().length) {
    return NextResponse.json({ error: "请先在服务端配置至少一个模型来源。" }, { status: 409, headers });
  }

  try {
    await writeProviderOrder(update);
    return await orderView();
  } catch {
    return NextResponse.json({ error: "无法确认调用顺序已保存，请重新加载后再试。" }, { status: 503, headers });
  }
}
