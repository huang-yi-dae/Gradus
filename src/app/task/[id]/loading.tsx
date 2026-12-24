import { BrandPageShell } from "@/components/task/brand-page-shell";
import { TaskDetailSkeleton } from "@/components/task/task-detail-skeleton";

export default function TaskDetailLoading() {
  return (
    <BrandPageShell railLabel="学习计划库" railHref="/app?view=plans">
      <TaskDetailSkeleton />
    </BrandPageShell>
  );
}
