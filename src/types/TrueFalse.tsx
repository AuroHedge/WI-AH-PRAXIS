import type { Question } from "../types/paper.ts";

type Props = {
  question: Question;
  setAnswer: (value: boolean) => void;
};

export default function TrueFalse({
  question,
  setAnswer,
}: Props) {
  return (
    <div className="tf-block">
      <button
        className={`tf-btn ${
          question.userAnswer === true ? "active" : ""
        }`}
        onClick={() => setAnswer(true)}
      >
        True
      </button>

      <button
        className={`tf-btn ${
          question.userAnswer === false ? "active" : ""
        }`}
        onClick={() => setAnswer(false)}
      >
        False
      </button>
    </div>
  );
}