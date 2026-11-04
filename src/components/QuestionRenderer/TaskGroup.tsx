import type {
  MCQQuestion,
  Question,
  ShortQuestion,
  TrueFalseQuestion,
} from "../../types/paper.ts";

import QuestionRenderer from "./QuestionRenderer";
import TaskContext from "./TaskContext";

import TrueFalseTask from "../../types/TrueFalseTask";
import McqTask from "../../types/McqTask";
import ClozeChoiceTask from "../../types/ClozeChoiceTask";
import CorrectionTask from "../../types/CorrectionTask";
import TransformationTask from "../../types/TransformationTask";
import WordFormationTask from "../../types/WordFormationTask";
import TableTask from "../../types/TableTask";
import MatchTask from "../../types/MatchTask";

type Props = {
  questions: Question[];
  setAnswer: (value: unknown) => void;
};

/**
 * A run of questions sharing one `task` id, rendered as a single page. The
 * layout is inferred from the question types, the optional `format` on a short
 * task, and the prompt markup, so the content stays plain text:
 *
 *   all truefalse             → straight TRUE/FALSE list
 *   all mcq                   → stems with options, one audio slot
 *   all mcq + gapped context  → passage with a picker under every gap
 *   short + format "table"    → numbered prompt | input rows
 *   short + format "match"    → items 1–10 each pick a letter A–N
 *   short + "V as a tick"     → line-correction table (passage | input)
 *   short + "complete the 2nd"→ sentence transformation
 *   anything else             → cloze passage with inline gaps
 *
 * Shared material (a reading passage, a sentence bank) lives in the first
 * question's `context` and prints once above the inputs.
 */
const isCorrection = (text: string) => /letter "V" as a tick/i.test(text);

export default function TaskGroup({ questions, setAnswer }: Props) {
  if (questions.every((question) => question.type === "truefalse")) {
    return (
      <>
        <TaskContext question={questions[0]} />
        <TrueFalseTask
          items={questions as TrueFalseQuestion[]}
          setAnswer={setAnswer}
        />
      </>
    );
  }

  if (questions.every((question) => question.type === "mcq")) {
    const mcqs = questions as MCQQuestion[];

    if (mcqs[0]?.context && /\(\d{1,2}\)\s*_{2,}/.test(mcqs[0].context)) {
      return <ClozeChoiceTask items={mcqs} setAnswer={setAnswer} />;
    }

    return (
      <>
        <TaskContext question={questions[0]} />
        <McqTask items={mcqs} setAnswer={setAnswer} />
      </>
    );
  }

  const shorts = questions.filter(
    (question): question is ShortQuestion => question.type === "short"
  );

  if (shorts.length === questions.length && shorts.length > 0) {
    const first = shorts[0];

    if (first.format === "table") {
      return <TableTask items={shorts} setAnswer={setAnswer} />;
    }

    if (first.format === "match") {
      return <MatchTask items={shorts} setAnswer={setAnswer} />;
    }

    const prompt = first.prompt ?? "";

    if (isCorrection(prompt)) {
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
      <TaskContext question={questions[0]} />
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
