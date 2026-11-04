import type { MCQQuestion } from "../types/paper.ts";

import MCQ from "./MCQ";
import QuestionPrompt from "../components/QuestionRenderer/QuestionPrompt";
import { idNumber, numberedText, taskInstructions } from "../lib/taskParse.ts";

type Props = {
  items: MCQQuestion[];
  setAnswer: (answers: Record<string, number>) => void;
};

/**
 * A listening task with several multiple-choice items on one audio track: the
 * instructions and the audio slot once, then each stem with its options.
 */
export default function McqTask({ items, setAnswer }: Props) {
  const commit = (id: string, value: number) => {
    const next: Record<string, number> = {};

    items.forEach((item) => {
      if (typeof item.userAnswer === "number") next[item.id] = item.userAnswer;
    });

    next[id] = value;
    setAnswer(next);
  };

  // Listening tasks carry an audio slot; a reading one must not.
  const hasAudio = /<audiofile>/i.test(items[0]?.prompt ?? "");
  const instructions = taskInstructions(items[0]?.prompt).join(" ");

  return (
    <div className="question-body">
      <QuestionPrompt
        text={`${instructions ? `| ${instructions}\n\n` : ""}${
          hasAudio ? "<audiofile>" : ""
        }`}
      />

      <div className="mcq-task">
        {items.map((item) => (
          <div className="mcq-task-row" key={item.id}>
            <span className="mcq-task-number">{idNumber(item.id)}</span>

            <div className="mcq-task-body">
              <p className="mcq-task-stem">
                {numberedText(item.prompt, idNumber(item.id))}
              </p>

              <MCQ
                question={item}
                setAnswer={(value) => commit(item.id, value)}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
