import type { Question } from "../types/paper.ts";

type Props = {
  question: Question;
  setAnswer: (value: string) => void;
};

export default function ShortAnswer({
  question,
  setAnswer,
}: Props) {
  return (
    <input
      className="short-input"
      value={question.userAnswer || ""}
      onChange={(e) => setAnswer(e.target.value)}
      placeholder="Type your answer..."
    />
  );
}