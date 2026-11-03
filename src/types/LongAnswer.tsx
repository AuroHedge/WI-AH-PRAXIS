import { useEffect, useRef } from "react";

import type { LongQuestion } from "../types/paper.ts";

type Props = {
  question: LongQuestion;
  setAnswer: (value: string) => void;
};

export default function LongAnswer({ question, setAnswer }: Props) {
  const value = typeof question.userAnswer === "string" ? question.userAnswer : "";
  const words = value.trim() ? value.trim().split(/\s+/).length : 0;

  const boxRef = useRef<HTMLTextAreaElement | null>(null);

  // Grow with the answer instead of trapping the writer behind an inner
  // scrollbar; the field never shrinks below its comfortable starting height.
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;

    box.style.height = "auto";
    box.style.height = `${box.scrollHeight}px`;
  }, [value]);

  return (
    <div className="long-block">
      <textarea
        ref={boxRef}
        className="long-input"
        value={value}
        onChange={(event) => setAnswer(event.target.value)}
        placeholder="Напишите ответ…"
        aria-label="Ответ"
        rows={8}
      />
      <span className="long-count">Слов: {words}</span>
    </div>
  );
}
