import type { Attempt } from "./attemptStore";

/**
 * Turning the account's history into a trajectory.
 *
 * The app keeps two timestamped logs — checked attempts (`attemptStore`) and
 * completed focus sessions (`focusStore`) — plus lifetime counters that carry
 * no dates (level, answers, solved). A trajectory over time can therefore be
 * built honestly from the two logs and nothing else:
 *
 *   - accuracy per checked attempt, split into mock and practice runs;
 *   - activity per day for a rolling window: minutes spent on checked runs and
 *     minutes completed in focus sessions;
 *   - accuracy per section id, replayed from each attempt's stored `layout` so
 *     repeated question ids across sections are never merged.
 *
 * Lifetime mastery (`solved`) has no timestamps, so it is deliberately **not**
 * plotted as a cumulative curve: placing today's total at an older date would
 * invent history. Its current totals live in the summary instead.
 *
 * Everything here is pure: no storage, no React, no clock except the `now`
 * argument, so `scripts/test-trajectory.mjs` can pin the arithmetic.
 */

export type FocusSessionLike = {
  minutes: number;
  at: number;
};

export type TrajectoryPoint = {
  id: string;
  at: number;
  scope: "mock" | "practice";
  percent: number;
  correct: number;
  graded: number;
  /** Human label stored with the attempt, used in the point tooltip. */
  label: string;
  paperId: string;
};

export type DayBucket = {
  /** Local calendar day, `YYYY-MM-DD`. */
  key: string;
  /** Local midnight of that day, epoch ms. */
  start: number;
  attempts: number;
  /** Minutes spent inside checked runs (the attempt's own clock). */
  taskMinutes: number;
  /** Completed focus-session minutes on that day. */
  focusMinutes: number;
  graded: number;
  correct: number;
};

export type SectionAccuracy = {
  id: string;
  label: string;
  correct: number;
  graded: number;
  percent: number;
};

export type TrajectorySummary = {
  attempts: number;
  mockAttempts: number;
  practiceAttempts: number;
  /** Pooled correct/graded across every checked attempt, `null` with none. */
  averageAccuracy: number | null;
  /** Best mock percentage, `null` with no graded mock. */
  bestMock: number | null;
  /** Distinct local days with at least one attempt or focus session. */
  activeDays: number;
  /** Consecutive active days ending today or yesterday. */
  streak: number;
  taskMinutes: number;
  focusMinutes: number;
};

export type Trajectory = {
  points: TrajectoryPoint[];
  mockPoints: TrajectoryPoint[];
  practicePoints: TrajectoryPoint[];
  days: DayBucket[];
  sections: SectionAccuracy[];
  summary: TrajectorySummary;
};

/** Section ids the municipal papers share, mapped to their Russian names. */
export const SECTION_LABELS: Record<string, string> = {
  listening: "Аудирование",
  integrated: "Аудирование + чтение",
  reading: "Чтение",
  "use-of-english": "Лексика и грамматика",
  writing: "Письмо",
};

const SECTION_ORDER = [
  "listening",
  "integrated",
  "reading",
  "use-of-english",
  "writing",
];

export function sectionLabel(id: string) {
  return SECTION_LABELS[id] ?? id;
}

function localDayKey(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");

  return `${y}-${m}-${d}`;
}

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

function percent(correct: number, graded: number) {
  return graded > 0 ? Math.round((correct / graded) * 100) : 0;
}

function finiteNonNegative(value: number) {
  return Number.isFinite(value) && value > 0 ? value : 0;
}

/**
 * Accuracy points for the line chart, in chronological order.
 *
 * Attempts with no graded questions (for example a Writing-only practice) have
 * nothing to plot and are skipped.
 */
export function buildPoints(attempts: Attempt[]): TrajectoryPoint[] {
  return attempts
    .filter((row) => row.graded > 0 && Number.isFinite(row.finishedAt))
    .slice()
    .sort((a, b) => a.finishedAt - b.finishedAt)
    .map((row) => ({
      id: row.id,
      at: row.finishedAt,
      scope: row.scope,
      percent: percent(row.correct, row.graded),
      correct: row.correct,
      graded: row.graded,
      label: row.label,
      paperId: row.paperId,
    }));
}

/** A rolling window of local days ending today, oldest first. */
export function buildDays(
  attempts: Attempt[],
  sessions: FocusSessionLike[],
  now: number,
  windowDays = 14
): DayBucket[] {
  const days: DayBucket[] = [];
  const byKey = new Map<string, DayBucket>();

  const today = new Date(now);
  const todayStart = startOfDay(today);

  for (let offset = windowDays - 1; offset >= 0; offset -= 1) {
    const date = new Date(todayStart);
    date.setDate(date.getDate() - offset);

    const bucket: DayBucket = {
      key: localDayKey(date),
      start: date.getTime(),
      attempts: 0,
      taskMinutes: 0,
      focusMinutes: 0,
      graded: 0,
      correct: 0,
    };

    days.push(bucket);
    byKey.set(bucket.key, bucket);
  }

  for (const row of attempts) {
    if (!Number.isFinite(row.finishedAt)) continue;

    const bucket = byKey.get(localDayKey(new Date(row.finishedAt)));
    if (!bucket) continue;

    bucket.attempts += 1;
    bucket.taskMinutes += finiteNonNegative(row.spentSec) / 60;
    bucket.graded += finiteNonNegative(row.graded);
    bucket.correct += finiteNonNegative(row.correct);
  }

  for (const session of sessions) {
    if (!Number.isFinite(session.at)) continue;

    const bucket = byKey.get(localDayKey(new Date(session.at)));
    if (!bucket) continue;

    bucket.focusMinutes += finiteNonNegative(session.minutes);
  }

  return days;
}

type Tally = { correct: number; graded: number };

/**
 * Accuracy per section id across every stored attempt.
 *
 * Newer rows carry `layout`, the `[sectionId, count]` partition recorded at
 * check time, so the flat result list can be split back into sections exactly.
 * Rows written before `layout` existed fall back to `sectionId` for practice
 * runs; a mock without a partition is skipped rather than guessed, because
 * question ids repeat in every section.
 */
export function buildSections(attempts: Attempt[]): SectionAccuracy[] {
  const tallies = new Map<string, Tally>();

  const accumulate = (sectionId: string, slice: Attempt["results"]) => {
    let tally = tallies.get(sectionId);
    if (!tally) {
      tally = { correct: 0, graded: 0 };
      tallies.set(sectionId, tally);
    }

    for (const result of slice) {
      if (result.correct === null) continue;

      tally.graded += 1;
      if (result.correct) tally.correct += 1;
    }
  };

  for (const row of attempts) {
    if (row.layout?.length) {
      let cursor = 0;

      for (const step of row.layout) {
        const count = Math.max(0, Math.trunc(step.count));
        accumulate(step.id, row.results.slice(cursor, cursor + count));
        cursor += count;
      }

      continue;
    }

    if (row.scope === "practice" && row.sectionId) {
      accumulate(row.sectionId, row.results);
    }
  }

  const rows: SectionAccuracy[] = [...tallies.entries()]
    .filter(([, tally]) => tally.graded > 0)
    .map(([id, tally]) => ({
      id,
      label: sectionLabel(id),
      correct: tally.correct,
      graded: tally.graded,
      percent: percent(tally.correct, tally.graded),
    }));

  const rank = (id: string) => {
    const index = SECTION_ORDER.indexOf(id);
    return index === -1 ? SECTION_ORDER.length : index;
  };

  return rows.sort(
    (a, b) => rank(a.id) - rank(b.id) || a.label.localeCompare(b.label, "ru")
  );
}

export function buildTrajectory(
  attempts: Attempt[],
  sessions: FocusSessionLike[],
  now: number,
  windowDays = 14
): Trajectory {
  const points = buildPoints(attempts);
  const days = buildDays(attempts, sessions, now, windowDays);
  const sections = buildSections(attempts);

  const mockPoints = points.filter((point) => point.scope === "mock");
  const practicePoints = points.filter((point) => point.scope === "practice");

  const totalCorrect = points.reduce((sum, point) => sum + point.correct, 0);
  const totalGraded = points.reduce((sum, point) => sum + point.graded, 0);

  const activeKeys = new Set<string>();

  for (const row of attempts) {
    if (Number.isFinite(row.finishedAt)) {
      activeKeys.add(localDayKey(new Date(row.finishedAt)));
    }
  }

  for (const session of sessions) {
    if (Number.isFinite(session.at)) {
      activeKeys.add(localDayKey(new Date(session.at)));
    }
  }

  const cursor = new Date(startOfDay(new Date(now)));

  if (!activeKeys.has(localDayKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }

  let streak = 0;

  while (activeKeys.has(localDayKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  let taskSeconds = 0;
  for (const row of attempts) taskSeconds += finiteNonNegative(row.spentSec);

  let focusMinutes = 0;
  for (const session of sessions) {
    focusMinutes += finiteNonNegative(session.minutes);
  }

  const bestMock = mockPoints.reduce<number | null>(
    (best, point) => (best === null || point.percent > best ? point.percent : best),
    null
  );

  return {
    points,
    mockPoints,
    practicePoints,
    days,
    sections,
    summary: {
      attempts: points.length,
      mockAttempts: mockPoints.length,
      practiceAttempts: practicePoints.length,
      averageAccuracy: totalGraded > 0 ? percent(totalCorrect, totalGraded) : null,
      bestMock,
      activeDays: activeKeys.size,
      streak,
      taskMinutes: Math.round(taskSeconds / 60),
      focusMinutes: Math.round(focusMinutes),
    },
  };
}
