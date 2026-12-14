"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getSubtaskRecord, patchSubtask } from "@/features/tasks/store";
import { useSubtaskById } from "@/features/tasks/use-tasks";
import { isDemoTaskId } from "@/features/demo/demo-task";
import { saveStepFeedback, type StepResponse } from "@/lib/api/tasks";
import { methodLabels, experienceLabels, type Experience } from "@/lib/learning-method";
import { timeFeedbackLabels, type TimeFeedback } from "@/lib/time-feedback";
import { totalHoursOf } from "@/lib/workload";

function TimeFeedbackToast({ stepId, completedAt, dismiss }: {
  stepId: string; completedAt: string; dismiss: () => void;
}) {
  const step = useSubtaskById(stepId);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  if (!step?.completed || !step.completedAt || new Date(step.completedAt).toISOString() !== completedAt) return null;

  async function respond(response: StepResponse) {
    if (busy || !step) return;
    setBusy(true);
    setFailed(false);
    try {
      await saveStepFeedback(step.taskId, stepId, completedAt, response);
      const current = getSubtaskRecord(stepId);
      if (current?.completed && current.completedAt && new Date(current.completedAt).toISOString() === completedAt) {
        patchSubtask(stepId, response.action === "timeFeedback"
          ? { timeFeedback: response.feedback } : { experience: response.feedback });
        if (response.action === "timeFeedback" ? current.experience : current.timeFeedback) {
          toast.success("已记录学习反馈");
          dismiss();
        }
      }
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card size="sm" tone="soft" role="group" aria-label="学习反馈" className="w-full gap-2 border-ink">
      <div className="flex items-center gap-2">
        <p className="min-w-0 flex-1 truncate text-body-sm font-bold" title={step.title}>已完成 · {step.title}</p>
        <Button size="xs" variant="outline" disabled={busy} onClick={dismiss}>
          {step.timeFeedback || step.experience ? "完成" : "跳过"}
        </Button>
      </div>
      {step.timeFeedback ? <p role="status" className="text-body-sm">已记录 · {timeFeedbackLabels[step.timeFeedback]}</p> : <>
        <p className="text-body-sm">预计共 {totalHoursOf(step)} 小时，实际用时如何？</p>
        <div className="grid grid-cols-3 gap-2">
          {(Object.keys(timeFeedbackLabels) as TimeFeedback[]).map((value) => (
            <Button key={value} variant="outline" size="sm" className="px-1" disabled={busy}
              onClick={() => void respond({ action: "timeFeedback", feedback: value })}>{timeFeedbackLabels[value]}</Button>
          ))}
        </div>
      </>}
      {step.experience ? <p role="status" className="text-body-sm">已记录 · {experienceLabels[step.experience]}</p> : <>
        <p className="text-body-sm">{step.learningMethod ? `这次${methodLabels[step.learningMethod]}的体验如何？` : "这一步的学习体验如何？"}</p>
        <div className="grid grid-cols-3 gap-2">
          {(Object.keys(experienceLabels) as Experience[]).map((value) => (
            <Button key={value} variant="outline" size="sm" className="px-1" disabled={busy}
              onClick={() => void respond({ action: "experience", feedback: value })}>{experienceLabels[value]}</Button>
          ))}
        </div>
      </>}
      {failed && <p role="alert" className="text-caption">本次反馈未保存，打卡不受影响。</p>}
    </Card>
  );
}

export function offerTimeFeedback(stepId: string) {
  const step = getSubtaskRecord(stepId);
  const id = "time-feedback-" + stepId;
  if (!step?.completed) {
    toast.dismiss(id);
    return false;
  }
  if (!step.completedAt || (step.timeFeedback && step.experience) || isDemoTaskId(step.taskId)) return false;
  const completedAt = new Date(step.completedAt).toISOString();
  toast.custom(() => <TimeFeedbackToast key={completedAt} stepId={stepId} completedAt={completedAt}
    dismiss={() => toast.dismiss(id)} />, { id, duration: 16000 });
  return true;
}
