import type { MultiQuestion } from "../types/paper.ts";

type Props = {
  question: MultiQuestion;
  setAnswer: (value: number[]) => void;
};

const LETTERS = ["A", "B", "C", "D", "E", "F", "G", "H"];

/**
 * "Mark all the people who …" — a checkbox list, not a radio group.
 *
 * Unlike `MCQ`, the options are not styled as a compact grid of tiles: the
 * statements here are long ("Residence of the British Ambassador"), and a
 * two-column grid would hide which one is ticked.
 */
export default function Multi({ question, setAnswer }: Props) {
  const picked = Array.isArray(question.userAnswer)
    ? (question.userAnswer as number[])
    : [];

  const toggle = (index: number) => {
    const next = picked.includes(index)
      ? picked.filter((value) => value !== index)
      : [...picked, index];

    setAnswer(next.sort((a, b) => a - b));
  };

  return (
    <div
      className="mcq-block multi-block"
      role="group"
      aria-label="Выберите все подходящие варианты"
    >
      {question.options.map((option, index) => {
        const active = picked.includes(index);

        return (
          <button
            key={index}
            type="button"
            role="checkbox"
            aria-checked={active}
            className={`mcq-option multi-option${active ? " is-selected" : ""}`}
            onClick={() => toggle(index)}
          >
            <span className="multi-box" aria-hidden="true">
              {active ? "✓" : ""}
            </span>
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
