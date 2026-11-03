/**
 * Level system — architecture only.
 *
 * Nothing renders this yet, and no XP is awarded at runtime: the point of this
 * module is to fix the vocabulary and the maths so the UI can be added later
 * without re-deciding what a level means.
 *
 * Design rules baked in here:
 *   - XP is derived from work already recorded (answered tasks, finished focus
 *     sessions), never from a second counter that could drift.
 *   - Awarding is pure: `xpFrom(activity)` → number. Whatever ends up storing
 *     the result only has to keep the raw counts.
 *   - Thresholds are monotonic and cheap to evaluate, so a badge can be shown
 *     on the dashboard without an extra network round trip.
 */

/** Raw, persisted counters a level is computed from. */
export type LevelActivity = {
  /** Tasks answered across every paper and practice run. */
  answeredTasks: number;
  /** Completed focus sessions, in minutes (sum of `FocusSession.minutes`). */
  focusMinutes: number;
};

/** A single level in the ladder. */
export type LevelDefinition = {
  /** 1-based. */
  level: number;
  /** Cumulative XP needed to reach this level. */
  xp: number;
  /** Short label for the badge, e.g. «Ученик». */
  title: string;
};

/** Where a student sits, and how far along the current level they are. */
export type LevelProgress = {
  level: number;
  title: string;
  /** XP earned in total. */
  xp: number;
  /** XP earned inside the current level. */
  xpIntoLevel: number;
  /** XP the current level spans (next threshold − this threshold). */
  xpForLevel: number;
  /** XP still needed for the next level; 0 at the top of the ladder. */
  xpToNext: number;
  /** 0…1, for a progress bar. 1 at the top of the ladder. */
  progress: number;
  /** True when the ladder is exhausted. */
  maxed: boolean;
};

/** Weight of one answered task. Kept low so breadth beats grinding one task. */
const XP_PER_TASK = 10;

/** Weight of one focus minute. */
const XP_PER_FOCUS_MINUTE = 1;

/** XP awarded for a finished paper (not a whole attempt — there are no results). */
const XP_PER_FINISHED_PAPER = 50;

/**
 * The ladder. Each entry starts the level named after it; the gap to the next
 * entry is what the bar fills. Growth is ~1.35× so early levels arrive quickly
 * and later ones need real work.
 */
export const LEVELS: readonly LevelDefinition[] = [
  { level: 1, xp: 0, title: "Новичок" },
  { level: 2, xp: 150, title: "Ученик" },
  { level: 3, xp: 400, title: "Практикант" },
  { level: 4, xp: 800, title: "Знаток" },
  { level: 5, xp: 1400, title: "Опытный" },
  { level: 6, xp: 2200, title: "Эксперт" },
  { level: 7, xp: 3200, title: "Мастер" },
  { level: 8, xp: 4500, title: "Наставник" },
] as const;

/** Total XP for the activity counted so far. */
export function xpFrom(
  activity: LevelActivity,
  finishedPapers = 0
): number {
  const tasks = Math.max(0, activity.answeredTasks);
  const minutes = Math.max(0, activity.focusMinutes);
  const papers = Math.max(0, finishedPapers);

  return (
    tasks * XP_PER_TASK +
    minutes * XP_PER_FOCUS_MINUTE +
    papers * XP_PER_FINISHED_PAPER
  );
}

/** Resolve XP to a position on the ladder. Pure; safe to call during render. */
export function levelProgress(xp: number): LevelProgress {
  const safeXp = Math.max(0, Math.round(xp));

  let index = 0;
  for (let i = 0; i < LEVELS.length; i += 1) {
    if (safeXp >= LEVELS[i].xp) index = i;
    else break;
  }

  const current = LEVELS[index];
  const next = LEVELS[index + 1] as LevelDefinition | undefined;

  const xpIntoLevel = safeXp - current.xp;
  const xpForLevel = next ? next.xp - current.xp : 0;
  const xpToNext = next ? next.xp - safeXp : 0;

  return {
    level: current.level,
    title: current.title,
    xp: safeXp,
    xpIntoLevel,
    xpForLevel,
    xpToNext,
    progress: next ? Math.min(1, xpIntoLevel / xpForLevel) : 1,
    maxed: !next,
  };
}

/** Convenience: activity straight to a position on the ladder. */
export function levelFrom(
  activity: LevelActivity,
  finishedPapers = 0
): LevelProgress {
  return levelProgress(xpFrom(activity, finishedPapers));
}
