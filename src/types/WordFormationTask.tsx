import type { ShortQuestion } from "../types/paper.ts";

import ShortAnswer from "./ShortAnswer";
import QuestionPrompt from "../components/QuestionRenderer/QuestionPrompt";
import { splitGaps, taskInstructions, wordFormationTask } from "../lib/taskParse.ts";

type Props = {
  items: ShortQuestion[];
  setAnswer: (answers: Record<string, string>) => void;
};

/**
 * "Use the word in capitals to form a new word" — the passage runs as prose
 * with a real input in every gap and the cue word printed beside it, instead of
 * ten pages that each reprint the whole text.
 */
export default function WordFormationTask({ items, setAnswer }: Props) {
  const task = wordFormationTask(items);
  const byNumber = new Map(
    task.gaps.map((gap) => [gap.number, gap.question] as const)
  );

  const commit = (question: ShortQuestion, value: string) => {
    const next: Record<string, string> = {};

    items.forEach((item) => {
      if (typeof item.userAnswer === "string" && item.userAnswer !== "") {
        next[item.id] = item.userAnswer;
      }
    });

    next[question.id] = value;
    setAnswer(next);
  };

  return (
    <div className="question-body">
      <QuestionPrompt
        text={taskInstructions(items[0]?.prompt)
          .map((line) => `| ${line}`)
          .join("\n")}
      />

      {task.example ? (
        <div className="cloze-example">
          <span className="cloze-example-label">Пример</span>

          <p className="cloze-example-text">
            {task.example.sentence.replace(/^0\.\s*/, "")}
            <span className="cloze-cue">{task.example.cue}</span>
          </p>

          <p className="cloze-example-answer">
            → <b>{task.example.answer}</b>
          </p>
        </div>
      ) : null}

      <div className="cloze-passage">
        {splitGaps(task.passage).map((piece, index) => {
          if (piece.kind === "text") {
            return <span key={index}>{piece.text}</span>;
          }

          const question = byNumber.get(piece.number);
          const cue = task.gaps.find((gap) => gap.number === piece.number)?.cue;

          if (!question) {
            return <span key={index}>____</span>;
          }

          return (
            <span className="cloze-gap" key={index}>
              <span className="cloze-gap-number">{piece.number}</span>

              <ShortAnswer
                question={question}
                setAnswer={(next) => commit(question, next)}
                compact
                placeholder="слово"
                ariaLabel={`Пропуск ${piece.number}: образовать слово`}
              />

              {cue ? <span className="cloze-cue">{cue}</span> : null}
            </span>
          );
        })}
      </div>
    </div>
  );
}
