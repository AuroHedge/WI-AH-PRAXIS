import type {
  MCQQuestion,
  Question,
  ShortQuestion,
  TrueFalseQuestion,
} from "../../types/paper.ts";

import QuestionRenderer from "./QuestionRenderer";

import TrueFalseTask from "../../types/TrueFalseTask";
import McqTask from "../../types/McqTask";
import CorrectionTask from "../../types/CorrectionTask";
import TransformationTask from "../../types/TransformationTask";
import WordFormationTask from "../../types/WordFormationTask";

type Props = {
  questions: Question[];
  setAnswer: (value: unknown) => void;
};

/**
 * A run of questions sharing one `task` id, rendered as a single page. The
 * layout is inferred from the question types and the prompt markup, so the
 * content stays plain text:
 *
 *   all truefalse             → straight TRUE/FALSE list
 *   all mcq                   → stems with options, one audio slot
 *   short + "V as a tick"     → line-correction table (passage | input)
 *   short + "complete the 2nd"→ sentence transformation
 *   anything else             → cloze passage with inline gaps
 */
export default function TaskGroup({ questions, setAnswer }: Props) {
  if (questions.every((question) => question.type === "truefalse")) {
    return (
      <TrueFalseTask
        items={questions as TrueFalseQuestion[]}
        setAnswer={setAnswer}
      />
    );
  }

  if (questions.every((question) => question.type === "mcq")) {
    return <McqTask items={questions as MCQQuestion[]} setAnswer={setAnswer} />;
  }

  const shorts = questions.filter(
    (question): question is ShortQuestion => question.type === "short"
  );

  if (shorts.length === questions.length && shorts.length > 0) {
    const prompt = shorts[0].prompt ?? "";

    if (/letter "V" as a tick/i.test(prompt)) {
      return <CorrectionTask items={shorts} setAnswer={setAnswer} />;
    }

    if (/complete the second sentence/i.test(prompt)) {
      return <TransformationTask items={shorts} setAnswer={setAnswer} />;
    }

    return <WordFormationTask items={shorts} setAnswer={setAnswer} />;
  }

  // Unknown mix of types: never show an empty page, fall back to the ordinary
  // one-question renderer stacked in order.
  return (
    <div className="question-body">
      {questions.map((question) => (
        <QuestionRenderer
          key={question.id}
          question={question}
          setAnswer={(value) => setAnswer({ [question.id]: value })}
        />
      ))}
    </div>
  );
}
