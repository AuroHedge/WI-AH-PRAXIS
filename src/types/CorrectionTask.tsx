import type { ShortQuestion } from "../types/paper.ts";

import ShortAnswer from "./ShortAnswer";
import QuestionPrompt from "../components/QuestionRenderer/QuestionPrompt";
import {
  correctionExamples,
  correctionRows,
  taskInstructions,
} from "../lib/taskParse.ts";

type Props = {
  items: ShortQuestion[];
  setAnswer: (answers: Record<string, string>) => void;
};

/**
 * "Find the word that should not be there": the passage on the left, one input
 * per line on the right. Typing V — or tapping the tick — marks a line as
 * correct. The real paper is a table, so this is too.
 */
export default function CorrectionTask({ items, setAnswer }: Props) {
  const rows = correctionRows(items);
  const examples = correctionExamples(items[0]?.prompt);

  const commit = (id: string, value: string) => {
    const next: Record<string, string> = {};

    items.forEach((item) => {
      if (typeof item.userAnswer === "string" && item.userAnswer !== "") {
        next[item.id] = item.userAnswer;
      }
    });

    next[id] = value;
    setAnswer(next);
  };

  return (
    <div className="question-body">
      <QuestionPrompt text={taskInstructions(items[0]?.prompt).map((line) => `| ${line}`).join("\n")} />

      {examples.length > 0 ? (
        <p className="correction-examples">
          <span className="qp-example-label">Примеры</span>{" "}
          {examples.map((example, index) => (
            <span key={index}>
              {index > 0 ? <br /> : null}

              <span className="correction-example-text">
                {example.text.split(/(\*[^*]+\*)/g).map((part, partIndex) =>
                  part.startsWith("*") && part.endsWith("*") && part.length > 2 ? (
                    <em key={partIndex}>{part.slice(1, -1)}</em>
                  ) : (
                    part
                  )
                )}
              </span>{" "}
              <span className="correction-example-answer">{example.answer}</span>
            </span>
          ))}
        </p>
      ) : null}

      <div className="correction-table" role="table" aria-label="Задание 1">
        <div className="correction-head" role="row">
          <span role="columnheader">№</span>
          <span role="columnheader">Строка</span>
          <span role="columnheader">Лишнее слово / V</span>
        </div>

        {rows.map((row) => {
          const value =
            typeof row.question.userAnswer === "string"
              ? row.question.userAnswer
              : "";
          const ticked = value.trim().toLowerCase() === "v";

          return (
            <div className="correction-row" role="row" key={row.question.id}>
              <span className="correction-number" role="cell">
                {row.number}
              </span>

              <p className="correction-text" role="cell">
                {row.text}
              </p>

              <div className="correction-input" role="cell">
                <ShortAnswer
                  question={row.question}
                  setAnswer={(next) => commit(row.question.id, next)}
                  compact
                  placeholder="V / слово"
                  ariaLabel={`Строка ${row.number}: лишнее слово`}
                />

                <button
                  type="button"
                  className={`correction-tick${ticked ? " is-selected" : ""}`}
                  aria-pressed={ticked}
                  aria-label={`Строка ${row.number} верна`}
                  title="Строка верна — поставить V"
                  onClick={() => commit(row.question.id, ticked ? "" : "V")}
                >
                  V
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
