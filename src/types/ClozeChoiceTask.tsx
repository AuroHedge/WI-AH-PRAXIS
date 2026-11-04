import type { MCQQuestion } from "../types/paper.ts";

import QuestionPrompt from "../components/QuestionRenderer/QuestionPrompt";
import { splitGaps, taskInstructions } from "../lib/taskParse.ts";

type Props = {
  items: MCQQuestion[];
  setAnswer: (answers: Record<string, number>) => void;
};

const LETTERS = ["A", "B", "C", "D", "E", "F"];

/** "1.7" → 7 */
const gapNumber = (id: string) => Number(id.split(".").pop());

/**
 * A gap fill whose gaps are multiple choice ("choose the word that fits best
 * for each space").
 *
 * The passage prints once with numbered gaps; under it each gap gets a row of
 * its options. Punching the chosen word back into the sentence was the other
 * option, but long options (whole clauses) would reflow the paragraph on every
 * click and shove the next gap off the screen.
 */
export default function ClozeChoiceTask({ items, setAnswer }: Props) {
  const context = items[0]?.context ?? "";

  // The passage may open with a title line ("# Planning a City"). It is not
  // part of the flow of gaps, so lift it out rather than printing the marker.
  const title = /^#\s+(.+)$/m.exec(context)?.[1];
  const passage = context.replace(/^#{1,2}\s+.+$/gm, "").trim();

  const commit = (id: string, value: number) => {
    const next: Record<string, number> = {};

    items.forEach((item) => {
      if (typeof item.userAnswer === "number") next[item.id] = item.userAnswer;
    });

    next[id] = value;
    setAnswer(next);
  };

  return (
    <div className="question-body">
      <QuestionPrompt
        text={taskInstructions(items[0]?.prompt)
          .map((line) => `| ${line}`)
          .join("\n")}
      />

      {title ? <h2 className="cloze-title">{title}</h2> : null}

      {/* The passage below is the shared context, printed with its gaps
          highlighted, so it must not also go through `TaskContext`. */}

      <div className="cloze-passage cloze-passage--marked">
        {splitGaps(passage).map((piece, index) =>
          piece.kind === "text" ? (
            <span key={index}>{piece.text}</span>
          ) : (
            <span className="cloze-mark" key={index}>
              {piece.number}
            </span>
          )
        )}
      </div>

      <div className="choice-gaps" role="group" aria-label="Пропуски">
        {items.map((item) => {
          const number = gapNumber(item.id);
          const value =
            typeof item.userAnswer === "number" ? item.userAnswer : null;

          return (
            <div className="choice-gap-row" key={item.id}>
              <span className="choice-gap-number">{number}</span>

              <div
                className="choice-gap-options"
                role="radiogroup"
                aria-label={`Пропуск ${number}`}
              >
                {item.options.map((option, index) => {
                  const active = value === index;

                  return (
                    <button
                      key={index}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      aria-label={`Пропуск ${number}: ${LETTERS[index] ?? index + 1}. ${option}`}
                      className={`choice-gap-option${active ? " is-selected" : ""}`}
                      onClick={() => commit(item.id, index)}
                    >
                      <span className="choice-gap-letter" aria-hidden="true">
                        {LETTERS[index] ?? index + 1}
                      </span>
                      {option}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
