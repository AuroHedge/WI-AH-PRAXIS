import type {
  LearnerSignal,
  Recommendation,
  SignalPaper,
  SignalSection,
} from "./types";

import { plural } from "../plural";

/**
 * The baseline recommender: a handful of rules over the user's own history.
 *
 * It exists for two reasons. First, it is what actually ships — beta accounts
 * must get a useful next step on day one, without a model, a key or a service.
 * Second, it defines the quality bar a hosted model has to beat: every card
 * carries the numbers behind it, so a replacement that cannot explain itself
 * looks worse, not smarter.
 *
 * The rules are intentionally few and each maps to one productive action:
 * finish what was started, re-drill what was measured weak, sit a full paper
 * when the parts are already solid. Nothing here recommends "spend more time",
 * because time on site is not the metric.
 */

/** Below this, a section that has been checked is worth re-drilling. */
const WEAK = 0.65;

/** Above this, the parts are strong enough to attempt the whole paper timed. */
const STRETCH = 0.72;

/** A dismissal hides a card for a week; it is "not now", not "never". */
export const DISMISS_MS = 7 * 86_400_000;

const MAX_ITEMS = 3;

function pct(value: number) {
  return `${Math.round(value * 100)}%`;
}

function taskCount(count: number) {
  return `${count} ${plural(count, "задание", "задания", "заданий")}`;
}

function weakestPaper(signal: LearnerSignal): SignalPaper {
  return signal.papers[0];
}

function practiceHref(paperId: string, sectionId: string) {
  return `/practice/${paperId}/${sectionId}`;
}

/**
 * Turn one section into a card, or nothing.
 *
 * The order of the checks matters: an unfinished run outranks a measured weak
 * one (there is work already paid for that has not produced a result yet), and
 * a never-opened section is the weakest candidate of all — it is a suggestion,
 * not evidence.
 */
function candidateFor(
  section: SignalSection,
  paper: SignalPaper
): Recommendation | null {
  const evidence = {
    paperId: section.paperId,
    sectionId: section.sectionId,
    answered: section.answered,
    total: section.total,
    graded: section.graded,
    correct: section.correct,
    accuracy: section.accuracy === null ? null : Math.round(section.accuracy * 1000) / 1000,
    runs: section.runs,
  };

  const base = {
    id: `${section.paperId}:${section.sectionId}`,
    href: practiceHref(section.paperId, section.sectionId),
    evidence,
  };

  // Started, never checked: the productive step is the check, not more reading.
  if (section.runs === 0 && section.answered > 0) {
    const share = section.total > 0 ? section.answered / section.total : 0;

    return {
      ...base,
      kind: "resume",
      title: `${section.sectionTitle} · ${paper.level}`,
      reason: `Начато ${section.answered} из ${section.total} — работа ещё не проверялась.`,
      score: Math.min(0.92, 0.62 + share * 0.18),
    };
  }

  if (section.accuracy !== null && section.accuracy < WEAK) {
    // Confidence grows with the size of the sample: 3 wrong out of 4 is a hint,
    // 12 out of 18 is a measurement.
    const confidence = Math.min(1, section.graded / 12);
    const gap = WEAK - section.accuracy;

    return {
      ...base,
      kind: "drill",
      title: `${section.sectionTitle} · ${paper.level}`,
      reason: `${pct(section.accuracy)} верных (${section.correct} из ${section.graded}), проверок: ${section.runs}.`,
      score: 0.52 + gap * 0.5 * confidence,
    };
  }

  if (section.runs === 0 && section.answered === 0) {
    return {
      ...base,
      kind: "unseen",
      title: `${section.sectionTitle} · ${paper.level}`,
      reason: `Раздел ещё не открывали — ${taskCount(section.total)}.`,
      score: 0.2,
    };
  }

  return null;
}

/**
 * Rank the candidates, then keep the best few.
 *
 * `dismissed` is a map of recommendation id → timestamp of the dismissal. The
 * entry expires on its own; nothing has to sweep it. If every card is hidden,
 * the panel says so instead of resurrecting one behind the user's back.
 */
export function rankLocally(
  signal: LearnerSignal,
  dismissed: Record<string, number> = {},
  now = Date.now()
): Recommendation[] {
  const hidden = new Set(
    Object.entries(dismissed)
      .filter(([, at]) => typeof at === "number" && now - at < DISMISS_MS)
      .map(([id]) => id)
  );

  const items: Recommendation[] = [];

  /**
   * Nothing checked *and* nothing answered: the very first thing to do is
   * produce a result, and the shortest route is one section rather than the
   * full paper. An account that has typed answers but never reached the key is
   * a different case — that one gets its `resume` card below, not a second
   * "start from zero" instruction.
   */
  const anythingAnswered = signal.papers.some((paper) => paper.answered > 0);
  const fresh = signal.overall.runs === 0 && !anythingAnswered;

  if (fresh) {
    const paper = weakestPaper(signal);
    const first = paper.sections.find((section) => section.total > 0);

    if (first) {
      const start: Recommendation = {
        id: `${paper.id}:${first.sectionId}`,
        kind: "start",
        title: `${first.sectionTitle} · ${paper.level}`,
        reason: "Проверенных работ пока нет. Один раздел без таймера — самый короткий вход.",
        href: practiceHref(paper.id, first.sectionId),
        score: 0.95,
        evidence: {
          paperId: paper.id,
          sectionId: first.sectionId,
          total: first.total,
        },
      };

      if (!hidden.has(start.id)) items.push(start);
    }
  }

  for (const paper of signal.papers) {
    for (const section of paper.sections) {
      if (section.total === 0) continue;

      /**
       * On a fresh account the `start` card is the whole answer. Listing every
       * untouched section beside it would fill the panel with three equally
       * valid doors and no recommendation, which is the one thing this engine
       * must not do. Once anything has been answered, "unseen" is a legitimate
       * suggestion again.
       */
      if (fresh) continue;

      const candidate = candidateFor(section, paper);

      if (!candidate || hidden.has(candidate.id)) continue;

      // Working inside a paper the user already opened is cheaper than a
      // context switch, so it gets a small nudge.
      const inProgress = paper.answered > 0 && paper.answered < paper.total;
      items.push(
        inProgress ? { ...candidate, score: candidate.score + 0.03 } : candidate
      );
    }
  }

  /**
   * Parts are good enough for the whole thing: this is the one card that
   * recommends the timed mode, and it only appears when the evidence supports
   * it. A timed paper on weak sections produces a bad score and teaches
   * nothing.
   */
  if (
    signal.overall.accuracy !== null &&
    signal.overall.accuracy >= STRETCH &&
    signal.overall.graded >= 20
  ) {
    for (const paper of signal.papers) {
      if (paper.mockRuns > 0 || paper.total === 0) continue;

      const id = `${paper.id}:mock`;

      if (hidden.has(id)) continue;

      items.push({
        id,
        kind: "stretch",
        // Every paper prints the same title ("Муниципальный этап ВсОШ"), so the
        // card names the variant by level and year instead; otherwise three
        // stretch rows read as three copies of one suggestion.
        title: `Пробник · ${paper.level} · ${paper.year}`,
        reason: `Общая точность ${pct(signal.overall.accuracy)} — можно проверить себя на времени.`,
        href: `/paper/${paper.id}`,
        score: 0.88,
        evidence: {
          paperId: paper.id,
          accuracy: Math.round(signal.overall.accuracy * 1000) / 1000,
          graded: signal.overall.graded,
        },
      });
    }
  }

  // Stable order: score first, then id, so identical runs never shuffle.
  return items
    .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id))
    .slice(0, MAX_ITEMS);
}

/**
 * Fold a model's scores onto the local candidates.
 *
 * The model is allowed to *rank* the actions, never to invent one: an id it
 * returns that the local engine did not propose is dropped, and the href,
 * title and reason stay ours. That is the whole safety model of the seam — a
 * bad model makes a mediocre shortlist, not a broken link or a claim.
 */
export function applyRemoteScores(
  candidates: Recommendation[],
  ranked: Array<{ id: string; score: number }>,
  limit = MAX_ITEMS
): Recommendation[] {
  const scores = new Map<string, number>();

  for (const row of ranked) {
    if (!row || typeof row.id !== "string") continue;
    if (typeof row.score !== "number" || !Number.isFinite(row.score)) continue;

    scores.set(row.id, Math.max(0, Math.min(1, row.score)));
  }

  return candidates
    .map((item) => {
      const score = scores.get(item.id);

      return score === undefined ? item : { ...item, score };
    })
    .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id))
    .slice(0, limit);
}
