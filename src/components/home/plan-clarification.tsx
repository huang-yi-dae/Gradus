"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";

interface Props {
  questions: string[];
  initialAnswers?: Record<string, string>;
  onSubmit: (answers: Record<string, string>) => void;
}

export function PlanClarification({ questions, initialAnswers, onSubmit }: Props) {
  const [answers, setAnswers] = useState(initialAnswers ?? {});
  const ready = questions.every((question) => answers[question]?.trim());
  return (
    <form className="space-y-3" onSubmit={(event) => {
      event.preventDefault();
      if (ready) onSubmit(answers);
    }}>
      <p className="text-body text-text-2">补充这些条件后继续原计划。回答问题不扣规划次数。</p>
      {questions.map((question) => (
        <label key={question} className="block space-y-1 text-body font-medium text-ink">
          {question}
          <Textarea
            rows={2}
            value={answers[question] ?? ""}
            maxLength={1000}
            required
            onChange={(event) => setAnswers({ ...answers, [question]: event.target.value })}
          />
        </label>
      ))}
      <Button type="submit" variant="app" size="sm" disabled={!ready}>按这些条件继续规划</Button>
    </form>
  );
}
