import { levelProgress } from "./levels";

/**
 * Level-up signal.
 *
 * Awarding XP is silent by itself; the level crossing is the one moment worth
 * a full-screen beat. `announceXp` compares the ladder before and after an
 * award and dispatches this when the rung changed, so the detection lives in
 * one place instead of every call site repeating it.
 */
export type LevelUpDetail = {
  /** Level the student just left. */
  from: number;
  /** Level they landed on. */
  to: number;
  /** Latin rank name of `to`. */
  title: string;
  /** Total XP after the award. */
  xp: number;
};

const EVENT = "praxis:level-up";

export function announceLevelUp(detail: LevelUpDetail) {
  window.dispatchEvent(new CustomEvent<LevelUpDetail>(EVENT, { detail }));
}

export function onLevelUp(handler: (detail: LevelUpDetail) => void) {
  const listener = (event: Event) => {
    handler((event as CustomEvent<LevelUpDetail>).detail);
  };

  window.addEventListener(EVENT, listener);

  return () => window.removeEventListener(EVENT, listener);
}

/**
 * Compare two XP totals and announce a crossing.
 *
 * Returns the new level when the ladder moved up, `null` when it did not.
 * Deliberately only forward: XP never goes down, but an award that lands on
 * the same rung must stay quiet.
 */
export function levelUpIfCrossed(before: number, after: number) {
  const from = levelProgress(before).level;
  const to = levelProgress(after).level;

  if (to <= from) return null;

  const detail: LevelUpDetail = {
    from,
    to,
    title: levelProgress(after).title,
    xp: Math.max(0, Math.round(after)),
  };

  announceLevelUp(detail);

  return detail;
}
