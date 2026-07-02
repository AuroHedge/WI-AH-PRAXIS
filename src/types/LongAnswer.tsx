import type { Question } from "../types/paper.ts";

type Props = {
  question: Question;
  setAnswer: (value: string) => void;
};

export default function LongAnswer({
  question,
  setAnswer,
}: Props) {
  return (
    <textarea
      className="long-input"
      value={question.userAnswer || ""}
      onChange={(e) => setAnswer(e.target.value)}
      placeholder="Write your answer..."
    />
  );
}