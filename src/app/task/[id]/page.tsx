import { TaskDetailPage } from "@/components/task/task-detail-page-v2";
import { getCurrentUser } from "@/lib/auth/current-user";
import { getSubtasksByTask, getTaskById } from "@/lib/db/queries";
import type { TaskWithSubtasks } from "@/lib/api/tasks";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function TaskPage({ params }: Props) {
  const [{ id }, user] = await Promise.all([params, getCurrentUser()]);

  let initialTask: TaskWithSubtasks | null = null;
  if (user) {
    const [task, subtasks] = await Promise.all([getTaskById(id), getSubtasksByTask(id)]);
    if (task && task.userId === user.id) {
      initialTask = { ...task, subtasks };
    }
  }

  return <TaskDetailPage taskId={id} initialTask={initialTask} />;
}
