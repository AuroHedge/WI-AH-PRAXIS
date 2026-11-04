import type { Question } from "../../types/paper";

import MCQ from "../../types/MCQ";
import Multi from "../../types/Multi";
import ShortAnswer from "../../types/ShortAnswer";
import LongAnswer from "../../types/LongAnswer";
import TrueFalse from "../../types/TrueFalse";
import ErrorHighlight from "../../types/ErrorHighlight";
import LetterChoice from "../../types/LetterChoice";
import { isLetterChoice } from "../../lib/letterChoice";

import { extractSentence } from "../../lib/questionPrompt";

import QuestionPrompt from "./QuestionPrompt";

type Props = {
  question: Question;
  setAnswer: (value: unknown) => void;
};

export default function QuestionRenderer({ question, setAnswer }: Props) {
  switch (question.type) {
    case "mcq":
      return (
        <div className="question-body">
          <QuestionPrompt text={question.prompt} stripOptions />
          <MCQ question={question} setAnswer={setAnswer} />
        </div>
      );

    case "multi":
      return (
        <div className="question-body">
          <QuestionPrompt text={question.prompt} stripOptions />
          <Multi question={question} setAnswer={setAnswer} />
        </div>
      );

    case "short":
      return (
        <div className="question-body">
          <QuestionPrompt
            text={question.prompt}
            stripBank={isLetterChoice(question)}
            stripLetterPrompt={isLetterChoice(question)}
          />
          {isLetterChoice(question) ? (
            <LetterChoice question={question} setAnswer={setAnswer} />
          ) : (
            <ShortAnswer question={question} setAnswer={setAnswer} />
          )}
        </div>
      );

    case "long":
      return (
        <div className="question-body">
          <QuestionPrompt text={question.prompt} />
          <LongAnswer question={question} setAnswer={setAnswer} />
        </div>
      );

    case "truefalse":
      return (
        <div className="question-body">
          <QuestionPrompt text={question.prompt} />
          <TrueFalse question={question} setAnswer={setAnswer} />
        </div>
      );

    case "error-highlight":
      return (
        <div className="question-body">
          <QuestionPrompt
            text={question.prompt}
            omitText={extractSentence(question.prompt)}
          />
          <ErrorHighlight question={question} setAnswer={setAnswer} />
        </div>
      );

    case "none":
      return (
        <div className="question-body">
          <QuestionPrompt
            text={question.prompt}
            className="question-prompt--intro"
          />
        </div>
      );

    default:
      // Every type is handled above; this keeps runtime-safe if content
      // ever introduces a new one.
      return (
        <div className="question-unsupported">
          Unsupported question type: {(question as { type?: string }).type}
        </div>
      );
  }
}
