import { Check, X } from "lucide-react";

import type { TrueFalseQuestion } from "../types/paper.ts";

import QuestionPrompt from "../components/QuestionRenderer/QuestionPrompt";
import { taskInstructions, trueFalseRows } from "../lib/taskParse.ts";

type Props = {
  items: TrueFalseQuestion[];
  setAnswer: (answers: Record<string, boolean>) => void;
};

/**
 * A whole TRUE/FALSE task on one page: the instructions and the audio slot
 * once, then a straight numbered list where every line carries its own T/F
 * pair. This is how the paper reads, instead of ten near-identical pages.
 */
export default function TrueFalseTask({ items, setAnswer }: Props) {
  const rows = trueFalseRows(items);

  const commit = (id: string, value: boolean) => {
    const next: Record<string, boolean> = {};

    items.forEach((item) => {
      const existing = item.userAnswer;
      if (existing === true || existing === false) next[item.id] = existing;
    });

    next[id] = value;
    setAnswer(next);
  };

  const instructions = taskInstructions(items[0]?.prompt).join(" ");
  // The marker may name its track (`<audiofile municipal-2025/l1.mp3>`).
  const audioMarker = /<audiofile(?:\s+[^>]*)?>/i.exec(items[0]?.prompt ?? "")?.[0];

  return (
    <div className="question-body">
      <QuestionPrompt
        audioLabel={items[0]?.title?.replace(/\s*-\s*Item\s*\d+$/i, "")}
        text={`${instructions ? `| ${instructions}\n\n` : ""}${
          audioMarker ?? ""
        }`}
      />

      <div className="tf-task">
        {rows.map((row, index) => {
          const value = row.question.userAnswer;

          return (
            <div className="tf-row" key={row.question.id} data-question-id={row.question.id}>
              <span className="tf-row-number">{index + 1}</span>

              <p className="tf-row-text">{row.statement}</p>

              <div
                className="tf-row-actions"
                role="radiogroup"
                aria-label={`Утверждение ${index + 1}: верно или неверно`}
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={value === true}
                  aria-label="Верно (TRUE)"
                  title="TRUE"
                  className={`tf-pill tf-pill--true${
                    value === true ? " is-selected" : ""
                  }`}
                  onClick={() => commit(row.question.id, true)}
                >
                  <Check size={14} aria-hidden="true" />
                  TRUE
                </button>

                <button
                  type="button"
                  role="radio"
                  aria-checked={value === false}
                  aria-label="Неверно (FALSE)"
                  title="FALSE"
                  className={`tf-pill tf-pill--false${
                    value === false ? " is-selected" : ""
                  }`}
                  onClick={() => commit(row.question.id, false)}
                >
                  <X size={14} aria-hidden="true" />
                  FALSE
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
