import type { ShortQuestion } from "../types/paper.ts";

import ShortAnswer from "./ShortAnswer";
import QuestionPrompt from "../components/QuestionRenderer/QuestionPrompt";
import {
  splitCloze,
  taskInstructions,
  transformationExample,
  transformationRows,
} from "../lib/taskParse.ts";

type Props = {
  items: ShortQuestion[];
  setAnswer: (answers: Record<string, string>) => void;
};

/**
 * "Complete the second sentence so that it means the same" — 10 sentence pairs
 * on one page. The original sits above in muted type, the cue word is an amber
 * chip, and the answer field sits in the blank instead of below it.
 */
export default function TransformationTask({ items, setAnswer }: Props) {
  const rows = transformationRows(items);
  const example = transformationExample(items[0]?.prompt);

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
      <QuestionPrompt
        text={taskInstructions(items[0]?.prompt)
          .map((line) => `| ${line}`)
          .join("\n")}
      />

      {example ? (
        <div className="transformation-example">
          <span className="transformation-example-label">Пример</span>

          <p className="transformation-example-original">{example.original}</p>

          <p className="transformation-example-target">
            <span className="transformation-cue">{example.cue}</span>
            {example.target}
          </p>
        </div>
      ) : null}

      <div className="transformation-list">
        {rows.map((row) => (
          <div className="transformation-row" key={row.question.id}>
            <span className="transformation-number">{row.number}</span>

            <div className="transformation-body">
              <p className="transformation-original">{row.original}</p>

              <div className="transformation-target">
                <span className="transformation-cue">{row.cue}</span>

                <span className="transformation-sentence">
                  {splitCloze(row.target).map((piece, index) =>
                    piece.kind === "text" ? (
                      <span key={index}>{piece.text}</span>
                    ) : (
                      <ShortAnswer
                        key={index}
                        question={row.question}
                        setAnswer={(next) => commit(row.question.id, next)}
                        compact
                        placeholder="…"
                        ariaLabel={`Пропуск в предложении ${row.number}`}
                      />
                    )
                  )}
                </span>

                {row.words ? (
                  <span className="transformation-words">
                    {row.words} words
                  </span>
                ) : null}
              </div>

              {row.comment ? (
                <p className="transformation-comment">{row.comment}</p>
              ) : null}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
