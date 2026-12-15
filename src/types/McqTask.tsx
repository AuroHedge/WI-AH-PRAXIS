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

  // Listening tasks carry an audio slot; a reading one must not. The marker may
  // name its track (`<audiofile municipal-2025/l1.mp3>`), so match the tag, not
  // the exact bare form.
  const audioMarker = /<audiofile(?:\s+[^>]*)?>/i.exec(items[0]?.prompt ?? "")?.[0];
  const hasAudio = Boolean(audioMarker);
  const instructions = taskInstructions(items[0]?.prompt).join(" ");

  return (
    <div className="question-body">
      <QuestionPrompt
        audioLabel={items[0]?.title?.replace(/\s*-\s*Item\s*\d+$/i, "")}
        text={`${instructions ? `| ${instructions}\n\n` : ""}${
          hasAudio ? audioMarker : ""
        }`}
      />

      <div className="mcq-task">
        {items.map((item) => (
          <div className="mcq-task-row" key={item.id}>
            <span className="mcq-task-number">{idNumber(item.id)}</span>

            <div className="mcq-task-body">
              {numberedText(item.prompt, idNumber(item.id)) && (
                <p className="mcq-task-stem">
                  {numberedText(item.prompt, idNumber(item.id))}
                </p>
              )}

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
