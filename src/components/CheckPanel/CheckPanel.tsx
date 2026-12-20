import { useMemo } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowCounterClockwise } from "@phosphor-icons/react";

import { useReview } from "../../lib/reviewStore";
import { useAllAttempts } from "../../lib/attemptStore";
import { EMPTY_ANSWER } from "../../lib/answerReview";

import "./CheckPanel.css";

type Props = {
  /** Starts a clean run of the same paper or section. */
  onRestart: () => void;
  /**
   * The section that follows this one in the paper, when the run is a
   * single-section practice. Rendering it here makes the checked section a
   * step rather than a dead end.
   */
  nextSection?: { paperId: string; id: string; title: string };
};

/**
 * The result of a checked run, pinned above the paper.
 *
 * Checking is a one-way door: the keys go under every task and this strip stays
 * at the top of the page, so the score follows the student through the review
 * instead of being a block they scroll past once. Kept to one line of numbers
 * for that reason — the per-question verdicts belong to the keys themselves,
 * not to a second table that repeats them.
 */
export default function CheckPanel({ onRestart, nextSection }: Props) {
  const review = useReview();
  const attempts = useAllAttempts();

  const attempt = useMemo(
    () => attempts.find((row) => row.id === review?.attemptId) ?? null,
    [attempts, review?.attemptId]
  );

  if (!review || !attempt) return null;

  const percent =
    attempt.graded === 0
      ? 0
      : Math.round((attempt.correct / attempt.graded) * 100);

  /**
   * Unanswered questions are graded wrong on purpose — a half-blank paper is not
   * a good paper. But they are not *mistakes*, and the strip sits over the run
   * the student just sat, so they are counted apart from the answers that were
   * actually wrong.
   *
   * A blank is recognised in the stored row itself (given is the em dash), not
   * as `graded − answered`: `answered` also counts the ungraded Writing task,
   * which would make a correct paper with a blank task report one mistake.
   */
  const wrongRows = attempt.results.filter((row) => row.correct === false);
  const skipped = wrongRows.filter((row) => row.given === EMPTY_ANSWER).length;
  const mistakes = wrongRows.length - skipped;

  const sameScope = attempts.filter(
    (row) =>
      row.paperId === attempt.paperId &&
      row.scope === attempt.scope &&
      row.sectionId === attempt.sectionId
  );

  return (
    <section
      className="check-panel"
      aria-label="Результат проверки"
      data-scope={attempt.scope}
    >
      <div className="check-row">
        <div className="check-score">
          <span className="check-percent">{percent}%</span>

          <span className="check-fraction">
            {attempt.correct} / {attempt.graded}
          </span>
        </div>

        <div className="check-xp">
          <span className="check-xp-value">+{attempt.xp}</span>
          <span className="check-xp-name">EduXP</span>
        </div>

        <div className="check-actions">
          <button
            type="button"
            className="check-cta check-cta--ghost"
            onClick={onRestart}
          >
            <ArrowCounterClockwise size={13} aria-hidden="true" />
            Ещё раз
          </button>

          <Link className="check-cta" to="/papers">
            К заданиям
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div className="check-facts">
        <span>{attempt.scope === "mock" ? "весь тест" : "раздел"}</span>

        <span>
          {attempt.answered} / {attempt.total} отвечено
        </span>

        <span>{mistakes === 0 ? "без ошибок" : `${mistakes} ошибочных`}</span>

        <span>{formatSpent(attempt.spentSec)}</span>

        <span>
          {sameScope.length === 1
            ? "первая попытка"
            : `попытка ${sameScope.length}`}
        </span>
      </div>

      {nextSection ? (
        <Link
          className="check-next"
          to={`/practice/${nextSection.paperId}/${nextSection.id}`}
        >
          <span className="check-next-label">продолжить раздел</span>
          <span className="check-next-title">{nextSection.title}</span>
          <ArrowRight size={15} aria-hidden="true" />
        </Link>
      ) : null}
    </section>
  );
}

function formatSpent(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;

  if (minutes === 0) return `${rest} с`;

  return `${minutes} мин ${String(rest).padStart(2, "0")} с`;
}
