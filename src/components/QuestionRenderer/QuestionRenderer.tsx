import type { Question } from "../../types/paper";

import MCQ from "../../types/MCQ";
import ShortAnswer from "../../types/ShortAnswer";
import LongAnswer from "../../types/LongAnswer";
import TrueFalse from "../../types/TrueFalse";
import NoQ from "../../types/NoQ"

type Props = {
  question: Question;
  setAnswer: (value: any) => void;
  readonly?: boolean;
};

export default function QuestionRenderer({
  question,
  setAnswer,
}: Props) {
  switch (question.type) {

    case "mcq":
      return (
        <>
          {question.prompt && (
            <p className="question-prompt">
              {question.prompt.trim()}
            </p>
          )}

          <MCQ question={question} setAnswer={setAnswer} />
        </>
      );

    case "short":
      return (
        <>
          {question.prompt && (
            <p className="question-prompt">
              {question.prompt.trim()}
            </p>
          )}

          <ShortAnswer question={question} setAnswer={setAnswer} />
        </>
      );

    case "long":
      return (
        <>
          {question.prompt && (
            <p className="question-prompt">
              {question.prompt.trim()}
            </p>
          )}

          <LongAnswer question={question} setAnswer={setAnswer} />
        </>
      );

    case "truefalse":
      return (
        <>
          {question.prompt && (
            <p className="question-prompt">
              {question.prompt.trim()}
            </p>
         )}

          <TrueFalse question={question} setAnswer={setAnswer} />
        </>
      );

      case "none":
      return (
        <>
          {question.prompt && (
            <p className="question-prompt">
              {question.prompt.trim()}
            </p>
          )}
          <NoQ question={question} setAnswer={setAnswer} readonly={true}/>
        </>
      );


    default:
      return (
        <div style={{ color: "white" }}>
          Unsupported question type: {question.type}
        </div>
      );
  }
}