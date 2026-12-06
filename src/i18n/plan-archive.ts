export function planArchiveLabels(zh: boolean) {
  return zh ? {
    archive: "归档",
    archived: "已归档",
    library: "归档计划",
    empty: "暂无归档计划",
    restore: "恢复到计划库",
    view: "查看详情",
    archivedToast: "已归档，腾出一个学习计划名额。",
    restoredToast: "已恢复到学习计划库。",
    limit: "学习计划名额已满。请先归档另一个已完成计划或删除一个计划。",
    incomplete: "所有步骤都完成后才能归档。",
    notFound: "学习计划已不存在或无法访问。",
    failed: "操作失败，请稍后重试。",
  } : {
    archive: "Archive",
    archived: "Archived",
    library: "Archived plans",
    empty: "No archived plans yet",
    restore: "Restore to plan library",
    view: "View details",
    archivedToast: "Plan archived. A plan slot is now available.",
    restoredToast: "Plan restored to your library.",
    limit: "Your plan library is full. Archive another completed plan or delete a plan first.",
    incomplete: "Complete every step before archiving this plan.",
    notFound: "This plan is no longer available.",
    failed: "Something went wrong. Please try again.",
  };
}
