import { Link } from "react-router-dom";
import { CaretRight, Trash } from "@phosphor-icons/react";

import type { Attempt } from "../../lib/attemptStore";
import { deleteAttempt } from "../../lib/attemptStore";

import "./AttemptHistory.css";

type Props = {
  attempts: Attempt[];
};

/**
 * One test's history, as a table.
 *
 * The mock and the practice runs are rendered as two separate lists by the
 * caller, because a timed paper and a section drilled without a clock are not
 * comparable and a single merged table invites the wrong reading.
 *
 * An empty list renders nothing at all. The caller only reaches here when it
 * has rows to show, so there is no "nothing yet" state to describe.
 *
 * Each row links to `/review/:attemptId`, where the stored per-question answers
 * and keys are shown again. The row is a link rather than a button so it can be
 * opened in a new tab and read alongside notes, and the delete control sits
 * outside the link so it cannot be triggered by opening the review.
 */
export default function AttemptHistory({ attempts }: Props) {
  if (attempts.length === 0) return null;

  // "Best" only means something when there is something to compare against,
  // and a tie should mark one row rather than all of them.
  const best =
    attempts.length > 1
      ? Math.max(
          ...attempts
            .filter((row) => row.graded > 0)
            .map((row) => row.correct / row.graded),
          0
        )
      : null;

  const bestIndex = attempts.findIndex(
    (row) =>
      best !== null && row.graded > 0 && row.correct / row.graded === best
  );

  return (
    <ul className="attempt-list">
      {attempts.map((attempt, index) => {
        const percent =
          attempt.graded === 0
            ? 0
            : Math.round((attempt.correct / attempt.graded) * 100);

        const isBest = index === bestIndex;

        return (
          <li key={attempt.id} className={`attempt-row${isBest ? " is-best" : ""}`}>
            <Link
              className="attempt-open"
              to={`/review/${attempt.id}`}
              title="Посмотреть разбор"
            >
              <span className="attempt-index">
                {String(attempts.length - index).padStart(2, "0")}
              </span>

              <span className="attempt-when">{when(attempt.finishedAt)}</span>

              <span className="attempt-score">
                <span className="attempt-percent">{percent}%</span>
                <span className="attempt-fraction">
                  {attempt.correct}/{attempt.graded}
                </span>
              </span>

              <span className="attempt-spent">{spent(attempt.spentSec)}</span>

              <span className="attempt-xp">+{attempt.xp} XP</span>

              <CaretRight
                className="attempt-chevron"
                size={13}
                aria-hidden="true"
              />
            </Link>

            <button
              type="button"
              className="attempt-remove"
              onClick={() => deleteAttempt(attempt.id)}
              aria-label="Удалить попытку"
              title="Удалить попытку"
            >
              <Trash size={13} aria-hidden="true" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function when(timestamp: number) {
  return new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(timestamp));
}

function spent(seconds: number) {
  if (seconds < 60) return `${seconds} с`;

  return `${Math.round(seconds / 60)} мин`;
}
