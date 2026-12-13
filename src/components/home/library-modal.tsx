"use client";

import { useEffect, useState } from "react";
import { LibraryResource } from "./library-resource";
import { CourseDirectory } from "./course-directory";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { fetchLibrary, type LibraryPage } from "@/lib/api/resources";
import { useSessionUser } from "@/lib/auth-shim";

export function LibraryModal({ onClose }: { onClose: () => void }) {
  const userId = useSessionUser((s) => s.auth.user?.id);
  const [request, setRequest] = useState({ q: "", page: 0 });
  const [catalog, setCatalog] = useState(false);
  function showLibrary() {
    setRequest({ q: "", page: 0 });
    setCatalog(false);
  }
  const [result, setResult] = useState<{
    owner: typeof userId; request: typeof request; data: LibraryPage | null;
  }>();
  useEffect(() => {
    if (catalog) return;
    const controller = new AbortController();
    void fetchLibrary(request.q, request.page, controller.signal).then((response) => {
      if (!controller.signal.aborted) {
        setResult({ owner: userId, request, data: response.ok ? response.data : null });
      }
    });
    return () => controller.abort();
  }, [userId, request, catalog]);
  const data = result && result.owner === userId && result.request === request ? result.data : undefined;

  return (
    <Modal open onClose={onClose} aria-label="学习资源库" title="学习资源库" width={620} footer={
      !catalog && (request.page > 0 || data?.hasMore) && (
        <div className="flex w-full items-center justify-between gap-2">
          <Button variant="outline" size="sm" disabled={!request.page}
            onClick={() => setRequest({ ...request, page: request.page - 1 })}>上一页</Button>
          <span className="text-body-sm text-text-2">第 {request.page + 1} 页</span>
          <Button variant="outline" size="sm" disabled={!data?.hasMore}
            onClick={() => setRequest({ ...request, page: request.page + 1 })}>下一页</Button>
        </div>
      )
    }>
      <div className="mb-3 flex gap-2" role="group" aria-label="资源范围">
        <Button variant={catalog ? "ghost" : "secondary"} size="sm" aria-pressed={!catalog}
          onClick={() => catalog && showLibrary()}>我的资源</Button>
        <Button variant={catalog ? "secondary" : "ghost"} size="sm" aria-pressed={catalog}
          onClick={() => setCatalog(true)}>精选课程</Button>
      </div>
      {catalog ? <CourseDirectory key={userId} onSaved={showLibrary} /> : <>
      <form className="flex gap-2" onSubmit={(event) => {
        event.preventDefault();
        setRequest({ q: String(new FormData(event.currentTarget).get("q") ?? "").trim(), page: 0 });
        event.currentTarget.parentElement?.scrollTo(0, 0);
      }}>
        <Input name="q" type="search" aria-label="搜索标题或网址" placeholder="搜索标题或网址" maxLength={100} />
        <Button type="submit">搜索</Button>
      </form>
      <div className="mt-4 text-body-sm text-text-2" role="status">
        {data === undefined ? "正在读取学习资源…" : data === null ? (
          <>暂时无法读取资源。<Button variant="outline" size="sm" onClick={() => setRequest({ ...request })}>重试</Button></>
        ) : !data.items.length ? (request.q ? "没有匹配的资源，试试其他关键词。" : "生成学习计划时，验证通过的资源会自动保存在这里。") : null}
      </div>
      <ul className="divide-y divide-bd-card">
        {data?.items.map((item) => <LibraryResource key={item.url} item={item} />)}
      </ul>
      </>}
    </Modal>
  );
}
