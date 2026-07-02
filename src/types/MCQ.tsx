import type { Question } from "../types/paper.ts";

type Props = {
  question: Question;
  setAnswer: (value: string) => void;
};

export default function MCQ({ question, setAnswer }: Props) {
  const options = ["A", "B", "C", "D"]; // placeholder system

  return (
    <div className="mcq-block">
      {options.map((opt) => (
        <button
          key={opt}
          className={`mcq-option ${
            question.userAnswer === opt ? "active" : ""
          }`}
          onClick={() => setAnswer(opt)}
        >
          {opt}
        </button>
      ))}
    </div>
  );
}