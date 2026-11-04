import { Link } from "react-router-dom";
import { Flame, Target, Timer } from "lucide-react";

import { useLevels } from "../../lib/levelStore";
import { EDUXP_NAME, XP_WEIGHTS, titleFor } from "../../lib/levels";
import { useAllAttempts } from "../../lib/attemptStore";

import "./EduXpPanel.css";

/**
 * The dashboard's main progression block.
 *
 * This is the largest surface the ladder has, so it answers the three
 * questions a bare rung cannot: where am I, what moved me, and what is next.
 * The numbers are derived from stored counters, never invented for display —
 * a stat the engine would not agree with is worse than no stat.
 */
export default function EduXpPanel() {
  const { progress, answered, solved, focusMinutes } = useLevels();
  const attempts = useAllAttempts();

  const nextTitle = titleFor(progress.level + 1);

  const checked = attempts.length;
  const best = bestMock(attempts);

  return (
    <section className="panel panel--12 eduxp-panel">
      <div className="panel-head">
        <h2 className="panel-title panel-title--accent">{EDUXP_NAME}</h2>
        <Link className="panel-link" to="/papers">
          К заданиям
        </Link>
      </div>

      <div className="eduxp-body">
        <div className="eduxp-rank">
          <span className="eduxp-tier">уровень</span>

          <div className="eduxp-rank-main">
            <span className="eduxp-level">{progress.level}</span>

            <div className="eduxp-rank-text">
              <span className="eduxp-title">{progress.title}</span>

              <span className="eduxp-xp">
                {progress.xp} XP всего · {progress.xpToNext} до «{nextTitle}»
              </span>
            </div>
          </div>
        </div>

        <div className="eduxp-bar-wrap">
          <div className="eduxp-bar-legend">
            <span>
              {progress.xpIntoLevel}/{progress.xpForLevel} XP на уровне
            </span>
            <span className="eduxp-bar-pct">
              {Math.round(progress.progress * 100)}%
            </span>
          </div>

          <div
            className="eduxp-bar"
            role="progressbar"
            aria-label={`Прогресс уровня ${progress.level}`}
            aria-valuemin={0}
            aria-valuemax={progress.xpForLevel}
            aria-valuenow={progress.xpIntoLevel}
          >
            <span style={{ width: `${Math.round(progress.progress * 100)}%` }} />
          </div>
        </div>
      </div>

      <div className="eduxp-stats">
        <div className="eduxp-stat">
          <span className="eduxp-stat-value">{answered}</span>
          <span className="eduxp-stat-label">
            <Target size={12} aria-hidden="true" /> ответов
          </span>
        </div>

        <div className="eduxp-stat">
          <span className="eduxp-stat-value">{solved.length}</span>
          <span className="eduxp-stat-label">
            <Flame size={12} aria-hidden="true" /> заданий освоено
          </span>
        </div>

        <div className="eduxp-stat">
          <span className="eduxp-stat-value">{focusMinutes}</span>
          <span className="eduxp-stat-label">
            <Timer size={12} aria-hidden="true" /> минут в фокусе
          </span>
        </div>

        <div className="eduxp-stat">
          <span className="eduxp-stat-value">{checked}</span>
          <span className="eduxp-stat-label">проверенных попыток</span>
        </div>

        <div className="eduxp-stat">
          <span className="eduxp-stat-value">{best === null ? "—" : `${best}%`}</span>
          <span className="eduxp-stat-label">лучший вариант</span>
        </div>
      </div>

      <p className="eduxp-foot">
        {XP_WEIGHTS.correct} XP за верный ответ · {XP_WEIGHTS.answered} XP за
        ответ · {XP_WEIGHTS.focusMinute} XP за минуту фокуса
      </p>
    </section>
  );
}

function bestMock(
  attempts: Array<{ scope: string; graded: number; correct: number }>
) {
  let best: number | null = null;

  for (const row of attempts) {
    if (row.scope !== "mock" || row.graded === 0) continue;

    const percent = Math.round((row.correct / row.graded) * 100);

    if (best === null || percent > best) best = percent;
  }

  return best;
}
