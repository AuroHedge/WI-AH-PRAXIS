import type { Paper } from "../../types/paper";
import type { Attempt } from "../attemptStore";
import type { LearnerSignal, SignalPaper, SignalSection } from "./types";

/**
 * Turning stored history into the feature table a recommender reads.
 *
 * This is the single seam between "what the app records" and "what a model
 * sees", which is why it is a pure function of explicit inputs: given papers,
 * attempts and progress counts it always answers the same thing, so it can be
 * tested without a browser and exported as a training row later.
 *
 * Section attribution uses the same rule as the answer review: `layout` is
 * authoritative when a run carries it, and older rows fall back to replaying
 * the flat result list against today's sections. Both are positional, which is
 * the only correct option — question ids restart at `1.1` in every section.
 */

/** Distinct UTC days, so "active" does not depend on the viewer's timezone. */
function dayKey(timestamp: number) {
  return new Date(timestamp).toISOString().slice(0, 10);
}

type Tally = { graded: number; correct: number; runs: number; lastRunAt: number };

/**
 * Split one attempt's results into per-section tallies.
 *
 * Unanswered questions are counted in `graded` and land as `correct: false`,
 * exactly as the check does: a blank is not neutral, and a model trained on
 * "answered only" would learn that skipping is free.
 */
function talliesFor(paper: Paper, attempt: Attempt): Map<string, Tally> {
  const out = new Map<string, Tally>();

  const plan = attempt.layout?.length
    ? attempt.layout.map((entry) => ({ id: entry.id, count: entry.count }))
    : attempt.scope === "practice" && attempt.sectionId
      ? [
          {
            id: attempt.sectionId,
            count: paper.sections
              .find((section) => section.id === attempt.sectionId)
              ?.questions.filter((question) => question.type !== "none").length ??
              attempt.results.length,
          },
        ]
      : paper.sections.map((section) => ({
          id: section.id,
          count: section.questions.filter((question) => question.type !== "none")
            .length,
        }));

  let cursor = 0;

  for (const step of plan) {
    const slice = attempt.results.slice(cursor, cursor + step.count);
    cursor += slice.length;

    if (slice.length === 0) continue;

    const tally = out.get(step.id) ?? {
      graded: 0,
      correct: 0,
      runs: 0,
      lastRunAt: 0,
    };

    for (const row of slice) {
      // Writing has no key; it is neither right nor wrong and must not dilute
      // accuracy. The run's own counters skip it the same way.
      if (row.correct === null) continue;

      tally.graded += 1;
      if (row.correct) tally.correct += 1;
    }

    // A run still counts as evidence the section was attempted, even when every
    // item in it was ungradeable.
    tally.runs += 1;
    tally.lastRunAt = Math.max(tally.lastRunAt, attempt.finishedAt);

    out.set(step.id, tally);
  }

  return out;
}

/**
 * Build the signal for one account.
 *
 * @param papers   the content library, in display order
 * @param attempts the account's checked runs, newest first
 * @param statsOf  per-paper answered counts; injected so this module never
 *                 touches storage and the numbers match the dashboard exactly
 * @param focusMinutes lifetime completed focus minutes
 */
export function buildSignal(
  papers: Paper[],
  attempts: Attempt[],
  statsOf: (paper: Paper) => { total: number; answered: number; sections: Array<{ id: string; total: number; answered: number }> },
  focusMinutes = 0,
  now = Date.now()
): LearnerSignal {
  const byPaper = new Map<string, Attempt[]>();

  for (const attempt of attempts) {
    const list = byPaper.get(attempt.paperId);

    if (list) list.push(attempt);
    else byPaper.set(attempt.paperId, [attempt]);
  }

  const signalPapers: SignalPaper[] = papers.map((paper) => {
    // Attempts may be stored under a legacy id; fold them onto the current one.
    const ids = [paper.id, ...(paper.legacyIds ?? [])];
    const rows = ids.flatMap((id) => byPaper.get(id) ?? []);

    const stats = statsOf(paper);
    const sectionStats = stats?.sections ?? [];
    const tallies = new Map<string, Tally>();

    for (const attempt of rows) {
      for (const [sectionId, tally] of talliesFor(paper, attempt)) {
        const merged = tallies.get(sectionId) ?? {
          graded: 0,
          correct: 0,
          runs: 0,
          lastRunAt: 0,
        };

        merged.graded += tally.graded;
        merged.correct += tally.correct;
        merged.runs += tally.runs;
        merged.lastRunAt = Math.max(merged.lastRunAt, tally.lastRunAt);

        tallies.set(sectionId, merged);
      }
    }

    const sections: SignalSection[] = paper.sections.map((section) => {
      const stat = sectionStats.find((entry) => entry.id === section.id);
      const tally = tallies.get(section.id);

      const graded = tally?.graded ?? 0;
      const correct = tally?.correct ?? 0;

      return {
        paperId: paper.id,
        paperLevel: paper.level,
        sectionId: section.id,
        sectionTitle: section.title.replace(/\s*\(.*?\)\s*$/, "").trim(),
        total:
          stat?.total ??
          section.questions.filter((question) => question.type !== "none").length,
        answered: stat?.answered ?? 0,
        runs: tally?.runs ?? 0,
        graded,
        correct,
        accuracy: graded > 0 ? correct / graded : null,
        lastRunAt: tally && tally.lastRunAt > 0 ? tally.lastRunAt : null,
      };
    });

    const mockRuns = rows.filter((row) => row.scope === "mock").length;

    return {
      id: paper.id,
      title: paper.title,
      level: paper.level,
      year: paper.year,
      total: stats?.total ?? sections.reduce((sum, section) => sum + section.total, 0),
      answered:
        stats?.answered ?? sections.reduce((sum, section) => sum + section.answered, 0),
      mockRuns,
      lastRunAt: rows.length
        ? Math.max(...rows.map((row) => row.finishedAt))
        : null,
      sections,
    };
  });

  const graded = signalPapers.reduce(
    (sum, paper) => sum + paper.sections.reduce((inner, section) => inner + section.graded, 0),
    0
  );

  const correct = signalPapers.reduce(
    (sum, paper) => sum + paper.sections.reduce((inner, section) => inner + section.correct, 0),
    0
  );

  const days = new Set(attempts.map((attempt) => dayKey(attempt.finishedAt)));

  return {
    generatedAt: now,
    papers: signalPapers,
    overall: {
      runs: attempts.length,
      graded,
      correct,
      accuracy: graded > 0 ? correct / graded : null,
      lastRunAt: attempts.length
        ? Math.max(...attempts.map((attempt) => attempt.finishedAt))
        : null,
      daysActive: days.size,
    },
    focusMinutes: Math.max(0, Math.floor(focusMinutes)),
  };
}
