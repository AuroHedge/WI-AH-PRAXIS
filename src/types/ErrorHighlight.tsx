import type { ErrorHighlightQuestion } from "../types/paper.ts";

import { extractSentence, tokenizeSentence } from "../lib/questionPrompt";
import { highlightList } from "../lib/userAnswer";

type Props = {
  question: ErrorHighlightQuestion;
  setAnswer: (value: { highlights: number[] }) => void;
};

export default function ErrorHighlight({ question, setAnswer }: Props) {
  const sentence = extractSentence(question.prompt);
  const words = tokenizeSentence(sentence);

  const picked = highlightList(question.userAnswer);
  // `null` = never answered, so the prompt's initial highlights show. An empty
  // array is a real answer meaning "I cleared every selection".
  const selected = picked ?? question.userHighlights ?? [];

  const toggle = (index: number) => {
    const highlights = selected.includes(index)
      ? selected.filter((value) => value !== index)
      : [...selected, index];

    setAnswer({ highlights });
  };

  return (
    <div
      className="eh-block"
      role="group"
      aria-label="Нажмите на неверные слова"
    >
      <p className="eh-sentence">
        {words.map((word, index) => {
          const active = selected.includes(index);

          return (
            <button
              key={`${word}-${index}`}
              type="button"
              className={`eh-word${active ? " is-selected" : ""}`}
              aria-pressed={active}
              onClick={() => toggle(index)}
            >
              {word}
            </button>
          );
        })}
      </p>
    </div>
  );
}
