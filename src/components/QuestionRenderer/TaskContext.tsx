import type { ReactNode } from "react";

import type { Question } from "../../types/paper";

import QuestionPrompt from "../QuestionRenderer/QuestionPrompt";

/**
 * The shared material of a grouped task: the reading passage, the sentence
 * bank, the word box, the numbered list of matching items.
 *
 * It prints once above the inputs instead of being repeated in every item's
 * prompt, and it is wrapped so the watermark cannot sit on top of it.
 */
export default function TaskContext({ question }: { question: Question }): ReactNode {
  if (!question.context) return null;

  return (
    <div className="task-context">
      <QuestionPrompt text={question.context} />
    </div>
  );
}
