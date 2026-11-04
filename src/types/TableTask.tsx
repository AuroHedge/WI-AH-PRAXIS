import type { ShortQuestion } from "../types/paper.ts";

import ShortAnswer from "./ShortAnswer";
import QuestionPrompt from "../components/QuestionRenderer/QuestionPrompt";
import TaskContext from "../components/QuestionRenderer/TaskContext";
import { taskInstructions, tableRows } from "../lib/taskParse.ts";

type Props = {
  items: ShortQuestion[];
  setAnswer: (answers: Record<string, string>) => void;
};

/**
 * A numbered list of short prompts answered in a column: the antonyms table
 * ("danger → ?") and the poem whose lines end in an "-ation" word.
 *
 * The labels are the items' own last prompt line, so the content stays plain
 * text; the number comes from the question id.
 */
export default function TableTask({ items, setAnswer }: Props) {
  const rows = tableRows(items);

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

      <div className="short-table" role="group" aria-label="Таблица ответов">
        {rows.map((row) => (
          <div className="short-table-row" key={row.question.id}>
            <span className="short-table-number">{row.number}</span>

            <span className="short-table-label">{row.label}</span>

            <ShortAnswer
              question={row.question}
              setAnswer={(next) => commit(row.question.id, next)}
              compact
              placeholder="ответ"
              ariaLabel={`Пункт ${row.number}`}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
