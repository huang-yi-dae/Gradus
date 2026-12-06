"use client";

import { useChinese } from "@/components/i18n/use-chinese";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { fetchProviderOrder, saveProviderOrder } from "@/lib/api/provider-order";
import type { ProviderOrderView } from "@/lib/provider-order";
import { ProviderOrderForm } from "./provider-order-form";

const searchLabels = {
  doubao: "豆包", yuanbao: "腾讯云元宝", bocha: "博查", tavily: "Tavily", serpapi: "SerpAPI", brave: "Brave",
};
const modelLabels = { gemini: "Gemini", byok: "OpenAI 兼容端点" };

export function ProviderSettings() {
  const zh = useChinese();
  const [settings, setSettings] = useState<ProviderOrderView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [requestId, setRequestId] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    void fetchProviderOrder(controller.signal).then(view => {
      if (!controller.signal.aborted) setSettings(view);
    }).catch(reason => {
      if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "加载失败。");
    });
    return () => controller.abort();
  }, [requestId]);

  if (error) {
    return (
      <div className="space-y-3">
        <p role="alert" className="text-body text-error">{error}</p>
        <Button variant="outline" size="sm" onClick={() => { setError(null); setRequestId(id => id + 1); }}>重试</Button>
      </div>
    );
  }
  if (!settings) return <p role="status" className="text-body text-text-2">正在加载调用顺序…</p>;

  return (
    <div className="grid items-start gap-4 md:grid-cols-2">
      <ProviderOrderForm
        title="检索来源"
        description="由上至下尝试，直到有来源返回符合域名白名单的结果。"
        labels={zh ? { ...searchLabels, tavily: "海外网页检索" } : searchLabels}
        initial={settings.search}
        save={async order => (await saveProviderOrder({ scope: "search", order })).search}
      />
      <ProviderOrderForm
        title={zh ? "模型接口" : "模型 API"}
        description="保存自定义顺序后会按列表使用已配置的模型。首选失败时，这次分析的后续调用会继续使用备用模型。"
        labels={zh ? { gemini: "谷歌模型", byok: "自定义兼容接口" } : modelLabels}
        initial={settings.models}
        save={async order => (await saveProviderOrder({ scope: "models", order })).models}
      />
    </div>
  );
}
