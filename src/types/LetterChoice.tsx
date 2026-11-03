import type { ShortQuestion } from "../types/paper.ts";

import { letterOptions } from "../lib/letterChoice.ts";

type Props = {
  question: ShortQuestion;
  setAnswer: (value: string) => void;
};

export default function LetterChoice({ question, setAnswer }: Props) {
  const options = letterOptions(question);
  const value =
    typeof question.userAnswer === "string"
      ? question.userAnswer.trim().toUpperCase()
      : "";

  return (
    <div className="letter-choice">
      <div
        className="letter-grid"
        role="radiogroup"
        aria-label="Выберите предложение, которое подходит к пропуску"
      >
        {options.map((option) => {
          const active = value === option.letter;

          return (
            <button
              key={option.letter}
              type="button"
              role="radio"
              aria-checked={active}
              className={`letter-tile${active ? " is-selected" : ""}`}
              onClick={() => setAnswer(active ? "" : option.letter)}
            >
              <span className="letter-tile-mark">{option.letter}</span>
              {option.text ? (
                <span className="letter-tile-text">{option.text}</span>
              ) : null}
            </button>
          );
        })}
      </div>

      <p className="letter-choice-hint">
        {value ? (
          <>
            Выбрано: <span className="letter-choice-value">{value}</span>
          </>
        ) : (
          "Нажмите на предложение, которое подходит к пропуску."
        )}
      </p>
    </div>
  );
}
