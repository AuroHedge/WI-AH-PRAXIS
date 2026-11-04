import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

import { EDUXP_NAME, levelProgress } from "../../lib/levels";
import { onLevelUp } from "../../lib/levelUp";
import type { LevelUpDetail } from "../../lib/levelUp";

import "./LevelUp.css";

/**
 * The level-up beat.
 *
 * A rung is the one reward the ladder cannot express in a toast: "+18 XP" is a
 * number, but "you are Eruditus now" is a change of standing. So the award
 * keeps its card and this takes the middle of the screen for three seconds —
 * the old rank, the new rank, and the number that opens the next one.
 *
 * Portalled to <body> and fixed, like the confetti, so no panel's `overflow`
 * or `transform` can clip it. It dismisses itself; a click or Escape ends it
 * early, because an overlay that holds the screen hostage stops being a reward.
 */

const HOLD_MS = 3400;

export default function LevelUpOverlay() {
  const [detail, setDetail] = useState<LevelUpDetail | null>(null);

  useEffect(() => {
    return onLevelUp((next: LevelUpDetail) => setDetail(next));
  }, []);

  useEffect(() => {
    if (!detail) return;

    const timer = window.setTimeout(() => setDetail(null), HOLD_MS);

    const skip = () => setDetail(null);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") skip();
    };

    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", skip);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", skip);
    };
  }, [detail]);

  if (!detail) return null;

  const progress = levelProgress(detail.xp);

  return createPortal(
    <div
      className="level-up"
      role="status"
      aria-live="polite"
      aria-label={`Новый уровень ${detail.to}: ${detail.title}`}
    >
      <div className="level-up-card">
        <span className="level-up-brand">{EDUXP_NAME}</span>

        <span className="level-up-kicker">новый уровень</span>

        <div className="level-up-rank">
          <span className="level-up-from">{detail.from}</span>

          <span className="level-up-arrow" aria-hidden="true">
            →
          </span>

          <span className="level-up-to">{detail.to}</span>
        </div>

        <span className="level-up-title">{detail.title}</span>

        <span className="level-up-foot">
          {progress.xp} XP · {progress.xpToNext} до «
          {levelProgress(progress.xp + progress.xpToNext).title}»
        </span>
      </div>
    </div>,
    document.body
  );
}
