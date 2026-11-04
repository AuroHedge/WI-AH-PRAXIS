import type { Question } from "../../types/paper";

import { givenText, keyText } from "../../lib/answerReview";
import { isCorrect } from "../../lib/grading";

import "./AnswerKey.css";

type Props = {
  questions: Question[];
};

/**
 * The key under a checked task.
 *
 * Only rendered after a run is checked — before that the paper is an exam and
 * the keys stay where they belong, in the content. Writing has no key, so it
 * reports effort instead of inventing a verdict.
 */
export default function AnswerKey({ questions }: Props) {
  const graded = questions.filter((question) => question.type !== "none");

  if (graded.length === 0) return null;

  return (
    <div className="answer-key">
      <span className="answer-key-label">Ключ</span>

      <ul className="answer-key-list">
        {graded.map((question) => {
          const key = keyText(question);
          const verdict = isCorrect(question);

          return (
            <li
              key={question.id}
              className={`answer-key-row${
                verdict === true
                  ? " is-correct"
                  : verdict === false
                    ? " is-wrong"
                    : ""
              }`}
            >
              <span className="answer-key-id">{question.id}</span>

              <span className="answer-key-given">{givenText(question)}</span>

              <span className="answer-key-value">
                {key === null ? "проверяется вручную" : key}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
