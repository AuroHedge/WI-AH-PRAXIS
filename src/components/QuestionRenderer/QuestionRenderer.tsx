import type { Question } from "../../types/paper";

import MCQ from "../../types/MCQ";
import ShortAnswer from "../../types/ShortAnswer";
import LongAnswer from "../../types/LongAnswer";
import TrueFalse from "../../types/TrueFalse";

type Props = {
  question: Question;
  setAnswer: (value: any) => void;
};

export default function QuestionRenderer({
  question,
  setAnswer,
}: Props) {
  switch (question.type) {
    case "mcq":
      return (
        <MCQ question={question} setAnswer={setAnswer} />
      );

    case "short":
      return (
        <ShortAnswer question={question} setAnswer={setAnswer} />
      );

    case "long":
      return (
        <LongAnswer question={question} setAnswer={setAnswer} />
      );

    case "truefalse":
      return (
        <TrueFalse question={question} setAnswer={setAnswer} />
      );

    default:
      return (
        <div style={{ color: "white" }}>
          Unsupported question type: {question.type}
        </div>
      );
  }
}