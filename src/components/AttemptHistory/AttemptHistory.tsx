import { Trash2 } from "lucide-react";

import type { Attempt } from "../../lib/attemptStore";
import { deleteAttempt } from "../../lib/attemptStore";

import "./AttemptHistory.css";

type Props = {
  attempts: Attempt[];
  empty: string;
};

/**
 * One test's history, as a table.
 *
 * The mock and the practice runs are rendered as two separate lists by the
 * caller, because a timed paper and a section drilled without a clock are not
 * comparable and a single merged table invites the wrong reading.
 */
export default function AttemptHistory({ attempts, empty }: Props) {
  if (attempts.length === 0) {
    return <p className="attempt-empty">{empty}</p>;
  }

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

            <button
              type="button"
              className="attempt-remove"
              onClick={() => deleteAttempt(attempt.id)}
              aria-label="Удалить попытку"
              title="Удалить попытку"
            >
              <Trash2 size={13} aria-hidden="true" />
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
