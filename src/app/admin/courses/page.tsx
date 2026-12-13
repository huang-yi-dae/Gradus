import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/admin-shell";
import { CourseReviewList } from "@/components/admin/course-review-list";
import { isAdminUser } from "@/lib/auth/admin";
import { getCurrentUser } from "@/lib/auth/current-user";

export default async function AdminCoursesPage() {
  if (!isAdminUser(await getCurrentUser())) redirect("/app");

  return (
    <AdminShell current="/admin/courses" title="课程审核"
      description="近 7 天至少 3 个注册账号的检索资源通过核验，其中至少 2 人认为有帮助。请核对课程原页、学习内容和访问条件。">
      <CourseReviewList />
    </AdminShell>
  );
}
