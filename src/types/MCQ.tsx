import type { MCQQuestion } from "../types/paper.ts";

type Props = {
  question: MCQQuestion;
  setAnswer: (value: number) => void;
};

const LETTERS = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L", "M", "N"];

/**
 * Short answers ("as beautiful as London.") read better as a 2-column grid of
 * tiles; long ones ("That they are not grounded in biological evidence.") need
 * the full width, so they stay a single-column list.
 */
const COMPACT_LIMIT = 34;

export default function MCQ({ question, setAnswer }: Props) {
  const compact = question.options.every(
    (option) => option.length <= COMPACT_LIMIT
  );

  return (
    <div
      className={`mcq-block${compact ? " is-compact" : ""}`}
      role="radiogroup"
    >
      {question.options.map((option, index) => {
        const active = question.userAnswer === index;

        return (
          <button
            key={index}
            type="button"
            role="radio"
            aria-checked={active}
            className={`mcq-option${active ? " is-selected" : ""}`}
            onClick={() => setAnswer(index)}
          >
            <span className="mcq-letter" aria-hidden="true">
              {LETTERS[index] ?? index + 1}
            </span>
            <span className="mcq-text">{option}</span>
          </button>
        );
      })}
    </div>
  );
}
