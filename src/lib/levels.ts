/**
 * Level ladder — pure maths, no state.
 *
 * The store that owns the counters is `lib/levelStore.ts`; this module only
 * turns counters into XP and XP into a position on the ladder, so it is safe
 * to call during render and trivial to test.
 *
 * Design rules:
 *   - XP is a *mixed coefficient*: a correct answer is worth several times a
 *     bare attempt, and focus minutes trickle. That way correctness drives the
 *     ladder without punishing practice that goes wrong.
 *   - The ladder never ends. Thresholds come from a formula, not a table, so a
 *     lifetime of practice always has a next rung to reach. Beyond the named
 *     tiers the last title is kept and numbered (Laureatus II …).
 *   - Nothing here reads storage or the network.
 *
 * The ladder is branded «Praxis EduXP». Titles are Latin on purpose: they are
 * ranks, not prose, and one alphabet keeps the chip, the badge and the docs
 * agreeing with each other.
 */

/** Raw, persisted counters a level is computed from. */
export type LevelActivity = {
  /** Tasks answered at least once, across every paper and practice run. */
  answered: number;
  /** Of those, the ones that matched the answer key. */
  correct: number;
  /** Lifetime focus minutes (completed sessions only). */
  focusMinutes: number;
};

/**
 * Weights. A correct task is five attempts' worth, so accuracy moves the bar
 * far more than volume — the ladder is a study signal, not a click counter.
 * A focus minute is a fifth of a correct answer, so the timer is a trickle
 * beside the exam itself: five hours at the clock does not outrank one honest
 * run through the paper.
 */
export const XP_WEIGHTS = {
  correct: 30,
  answered: 6,
  focusMinute: 1,
} as const;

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
  /** XP still needed for the next level. */
  xpToNext: number;
  /** 0…1, for a progress bar. */
  progress: number;
};

/**
 * XP needed to reach level 2 — one active week.
 *
 * Calibrated against the content that exists today (74 tasks): a student who
 * answers the whole paper in their first week with a realistic ~60% accuracy
 * collects 74·6 + 44·30 ≈ 1 764 XP from answers plus ~300 from focus minutes —
 * about 2 000. So level 2 is "one solid week", exactly as intended: reachable
 * for anyone who actually works, out of reach for someone who opens the app
 * once.
 *
 * Repeats pay much less, because the accuracy bonus is capped by the number of
 * tasks ever mastered: a second run of the same paper is worth ~450 XP plus
 * focus minutes. That is deliberate — the ladder rewards new work, not grinding
 * the one paper that exists.
 */
export const XP_BASE = 2000;

/**
 * How much longer each level is than the one before it.
 *
 * 1.2 means every rung costs 20% more than the last: 2 000, then 2 400 more,
 * then 2 880 more, and so on. That is the whole "progressively harder" rule —
 * a constant gap would make level 1 and level 10 the same effort, which is
 * exactly what a linear formula (`x·1000/5`) would have done.
 */
const XP_GROWTH = 1.2;

/**
 * Cumulative XP needed to *reach* a level.
 *
 * Level 1 starts at 0. Each level's span is `XP_BASE · growth^(k−1)`, so the
 * curve is geometric rather than linear:
 *
 *   `threshold(n) = XP_BASE · (growth^k − 1) / (growth − 1)` where `k = n − 1`.
 *
 * In practice: level 2 = 2 000 XP, level 3 = 4 400, level 4 = 7 280, level 5
 * = 10 736, level 6 = 14 883, level 7 = 19 860, level 8 = 25 832. The ladder is
 * still unbounded — the formula always has a next rung — so there is no "max
 * level" to run out of.
 */
export function xpForLevel(level: number): number {
  const k = Math.max(0, level - 1);

  if (k === 0) return 0;

  return Math.round((XP_BASE * (XP_GROWTH ** k - 1)) / (XP_GROWTH - 1));
}

/** Brand name for the ladder, used wherever the score is explained. */
export const EDUXP_NAME = "Praxis EduXP";

/**
 * Named tiers — Latin words, not English ones that merely look Latin.
 *
 * `Tiro` is the recruit of a legion, `Discipulus` the learner, `Peritus` the
 * one who has done the work, `Magister` the one who can teach it. The ladder
 * climbs from soldier to scholar, which is the progression the trainer wants.
 */
const TITLES = [
  "Tiro",
  "Discipulus",
  "Peritus",
  "Eruditus",
  "Exercitatus",
  "Doctus",
  "Magister",
  "Laureatus",
] as const;

const ROMAN: ReadonlyArray<readonly [number, string]> = [
  [1000, "M"],
  [900, "CM"],
  [500, "D"],
  [400, "CD"],
  [100, "C"],
  [90, "XC"],
  [50, "L"],
  [40, "XL"],
  [10, "X"],
  [9, "IX"],
  [5, "V"],
  [4, "IV"],
  [1, "I"],
];

function roman(value: number) {
  let left = value;
  let out = "";

  for (const [size, glyph] of ROMAN) {
    while (left >= size) {
      out += glyph;
      left -= size;
    }
  }

  return out;
}

/** Badge label for a level. Unbounded: the top tier keeps counting. */
export function titleFor(level: number): string {
  const safe = Math.max(1, Math.floor(level));

  if (safe <= TITLES.length) return TITLES[safe - 1];

  // Level 9 is "Laureatus II", level 10 "Laureatus III", and so on. Past the
  // point a numeral still reads, fall back to plain digits rather than growing
  // an unreadable run of glyphs.
  const step = safe - TITLES.length + 1;

  return `${TITLES[TITLES.length - 1]} ${step > 39 ? step : roman(step)}`;
}

/**
 * Visual band used by the sidebar. Five bands is enough to make progress
 * visible without inventing a colour per level. The bands sit lower than the
 * original linear ladder allowed: with the geometric curve level 6 costs
 * ≈ 14 900 XP — most of a term of work — so the top band has to start well
 * before the last named title or nobody would ever see it.
 */
export function levelTier(level: number): 1 | 2 | 3 | 4 | 5 {
  if (level >= 6) return 5;
  if (level >= 4) return 4;
  if (level >= 3) return 3;
  if (level >= 2) return 2;

  return 1;
}

/** Total XP for the activity counted so far. */
export function xpFrom(activity: LevelActivity): number {
  const answered = Math.max(0, activity.answered);
  const correct = Math.min(Math.max(0, activity.correct), answered);
  const minutes = Math.max(0, activity.focusMinutes);

  return (
    correct * XP_WEIGHTS.correct +
    answered * XP_WEIGHTS.answered +
    minutes * XP_WEIGHTS.focusMinute
  );
}

/** Resolve XP to a position on the ladder. Pure; safe to call during render. */
export function levelProgress(xp: number): LevelProgress {
  const safeXp = Math.max(0, Math.round(xp));

  // The ladder is unbounded, so find the last rung at or below this XP. Levels
  // get further apart, so the loop is short even for very large totals.
  let level = 1;
  while (xpForLevel(level + 1) <= safeXp) level += 1;

  const floor = xpForLevel(level);
  const next = xpForLevel(level + 1);

  const xpIntoLevel = safeXp - floor;
  const xpForLevelSpan = next - floor;

  return {
    level,
    title: titleFor(level),
    xp: safeXp,
    xpIntoLevel,
    xpForLevel: xpForLevelSpan,
    xpToNext: next - safeXp,
    progress: Math.min(1, xpIntoLevel / xpForLevelSpan),
  };
}
