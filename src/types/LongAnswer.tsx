import type { LongQuestion } from "../types/paper.ts";

type Props = {
  question: LongQuestion;
  setAnswer: (value: string) => void;
};

export default function LongAnswer({ question, setAnswer }: Props) {
  const value = typeof question.userAnswer === "string" ? question.userAnswer : "";
  const words = value.trim() ? value.trim().split(/\s+/).length : 0;

  return (
    <div className="long-block">
      <textarea
        className="long-input"
        value={value}
        onChange={(event) => setAnswer(event.target.value)}
        placeholder="Напишите ответ…"
        aria-label="Ответ"
        rows={12}
      />
      <span className="long-count">Слов: {words}</span>
    </div>
  );
}
