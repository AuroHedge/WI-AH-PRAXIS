import type { ShortQuestion } from "../types/paper.ts";

import QuestionPrompt from "../components/QuestionRenderer/QuestionPrompt";
import TaskContext from "../components/QuestionRenderer/TaskContext";
import { bankOptions, matchRows, taskInstructions } from "../lib/taskParse.ts";

type Props = {
  items: ShortQuestion[];
  setAnswer: (answers: Record<string, string>) => void;
};

const LETTERS = "ABCDEFGHIJKLMN".split("");

/**
 * "Match items 1–10 to the phenomena A–N."
 *
 * The numbered items and the bank of phenomena print once; each item row then
 * carries a compact A–N picker. A select element would be shorter to write but
 * would be unusable on the phone layouts the rail collapses into, so the
 * letters stay buttons.
 */
export default function MatchTask({ items, setAnswer }: Props) {
  const rows = matchRows(items);
  const bank = bankOptions(items[items.length - 1]?.context ?? items[0]?.prompt);
  const letters = bank.length
    ? bank.map((option) => option.letter)
    : LETTERS.slice(0, 10);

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

      <TaskContext question={items[0]} />

      <div className="match-task" role="group" aria-label="Сопоставление">
        {rows.map((row) => {
          const value =
            typeof row.question.userAnswer === "string"
              ? row.question.userAnswer.trim().toUpperCase()
              : "";

          // Gap-fill tasks ("which sentence fits gap 4?") keep their numbered
          // blanks in the passage, so the row has no label of its own. Stacking
          // the picker under an empty line left a blank band per gap; the
          // number and the letters share one line instead.
          const bare = row.label.trim() === "";

          return (
            <div
              className={`match-row${bare ? " match-row--bare" : ""}`}
              key={row.question.id}
            >
              <span className="match-number">{row.number}</span>

              {bare ? null : <span className="match-label">{row.label}</span>}

              <div className="match-letters" role="radiogroup" aria-label={`Пункт ${row.number}`}>
                {letters.map((letter) => {
                  const active = value === letter;

                  return (
                    <button
                      key={letter}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      aria-label={`Пункт ${row.number}: вариант ${letter}`}
                      className={`match-letter${active ? " is-selected" : ""}`}
                      onClick={() => commit(row.question.id, active ? "" : letter)}
                    >
                      {letter}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
