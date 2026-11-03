import { levelTier } from "../../lib/levels";
import { useLevels } from "../../lib/levelStore";

import "./LevelBadge.css";

/**
 * Compact level readout for the dashboard header.
 *
 * Deliberately one line: title, rung, and a thin bar. The ladder is a slow
 * signal, so a panel of its own would overstate it.
 */
export default function LevelBadge() {
  const { progress } = useLevels();

  return (
    <div
      className={`level-badge tier-${levelTier(progress.level)}`}
      title={`${progress.xp} XP · до следующего уровня ${progress.xpToNext}`}
    >
      <span className="level-badge-title">{progress.title}</span>
      <span className="level-badge-rung">{progress.level}</span>

      <span
        className="level-badge-bar"
        role="progressbar"
        aria-label="Прогресс уровня"
        aria-valuemin={0}
        aria-valuemax={progress.xpForLevel}
        aria-valuenow={progress.xpIntoLevel}
      >
        <span style={{ width: `${Math.round(progress.progress * 100)}%` }} />
      </span>
    </div>
  );
}
