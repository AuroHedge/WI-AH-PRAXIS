import type { ShortQuestion } from "../types/paper.ts";

type Props = {
  question: ShortQuestion;
  setAnswer: (value: string) => void;
  /** Compact variant used inside task tables. */
  compact?: boolean;
  placeholder?: string;
  ariaLabel?: string;
};

export default function ShortAnswer({
  question,
  setAnswer,
  compact,
  placeholder = "Введите ответ…",
  ariaLabel = "Ответ",
}: Props) {
  return (
    <input
      className={`short-input${compact ? " short-input--compact" : ""}`}
      type="text"
      value={typeof question.userAnswer === "string" ? question.userAnswer : ""}
      onChange={(event) => setAnswer(event.target.value)}
      placeholder={placeholder}
      aria-label={ariaLabel}
      autoComplete="off"
      autoCapitalize="off"
      autoCorrect="off"
      spellCheck={false}
    />
  );
}
