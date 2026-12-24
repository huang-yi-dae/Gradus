import { HomePage } from "@/components/home";
import { getCurrentUser } from "@/lib/auth/current-user";
import { commerceEnabled } from "@/lib/commerce/catalog";
import { getTasksWithSubtasksByUser } from "@/lib/db/queries";
import { getUserStatsByUser } from "@/lib/db/queries/user-stats";
import { NAV_ITEMS, type NavView } from "@/components/layout/nav-items";

/**
 * 产品应用入口（今日面板）。
 * 服务端并行解析当前用户与视图参数，并预取当前用户的任务列表与学习统计，
 * 让首屏直接渲染数据而无需等待客户端水合后再发 /api/tasks 与 /api/user/stats 请求。
 */
interface AppPageProps {
  searchParams: Promise<{ view?: string }>;
}

function getInitialView(view?: string): NavView {
  return NAV_ITEMS.find((item) => item.id === view)?.id ?? "today";
}

export default async function AppPage({ searchParams }: AppPageProps) {
  const [{ view }, user] = await Promise.all([searchParams, getCurrentUser()]);
  const [initialTasks, initialStats] = user
    ? await Promise.all([getTasksWithSubtasksByUser(user.id), getUserStatsByUser(user.id)])
    : [undefined, null];

  return (
    <main style={{ height: "100%", overflow: "hidden" }}>
      <HomePage
        initialView={getInitialView(view)}
        commerceEnabled={commerceEnabled()}
        initialTasks={initialTasks}
        initialTasksUserId={user?.id ?? null}
        initialStats={initialStats}
      />
    </main>
  );
}
