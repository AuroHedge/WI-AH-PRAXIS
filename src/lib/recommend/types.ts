/**
 * The recommendation contract.
 *
 * Everything here is plain data so the same shape can come from the local
 * heuristic today and from a hosted model later without the UI noticing. The
 * model never gets to name a destination: it receives a fixed candidate list
 * and returns scores, so `href` is always one of our own routes.
 */

/**
 * Why a card is on screen. Kept as a short closed set because the admin
 * dashboard aggregates feedback by it; a free-form tag would scatter into a
 * hundred spellings after a month.
 *
 *   start    nothing has been checked yet
 *   resume   a paper is partly answered
 *   drill    a section was measured and is weak
 *   unseen   a section exists that has never been opened
 *   stretch  accuracy is good enough for a timed full paper
 */
export type RecommendationKind =
  | "start"
  | "resume"
  | "drill"
  | "unseen"
  | "stretch";

export type Recommendation = {
  /** Stable across renders, so feedback sticks to the same card. */
  id: string;
  kind: RecommendationKind;
  title: string;
  /** One sentence of evidence, never a generic nudge. */
  reason: string;
  /** An app route; produced locally, never accepted from a model. */
  href: string;
  /** 0…1, higher is more urgent. Used for ordering, not shown to the user. */
  score: number;
  /** The numbers the decision was made from, kept for debugging and export. */
  evidence: Record<string, number | string | null>;
};

/**
 * One section as the user currently stands in it.
 *
 * `answered` comes from the saved progress snapshots (what the student typed),
 * `graded`/`correct` from checked runs (what the key said). They answer
 * different questions on purpose: "not opened" is not the same as "opened and
 * got wrong", and collapsing them would recommend the wrong next step.
 */
export type SignalSection = {
  paperId: string;
  paperLevel: string;
  sectionId: string;
  sectionTitle: string;
  total: number;
  answered: number;
  runs: number;
  graded: number;
  correct: number;
  /** `null` when the section has never been checked. */
  accuracy: number | null;
  lastRunAt: number | null;
};

export type SignalPaper = {
  id: string;
  title: string;
  level: string;
  year: number;
  total: number;
  answered: number;
  /** Checked runs of the whole paper, as opposed to section drills. */
  mockRuns: number;
  lastRunAt: number | null;
  sections: SignalSection[];
};

/**
 * Everything a recommender is allowed to know.
 *
 * Deliberately *not* included: answers, written text, usernames, account ids.
 * The signal is the user's own history, reduced to counts and timestamps, so
 * exporting it to a model cannot leak what a student wrote.
 */
export type LearnerSignal = {
  generatedAt: number;
  papers: SignalPaper[];
  overall: {
    runs: number;
    graded: number;
    correct: number;
    accuracy: number | null;
    lastRunAt: number | null;
    /** Distinct UTC days with at least one checked run. */
    daysActive: number;
  };
  focusMinutes: number;
};

/** What the hook renders: the cards plus where they came from. */
export type RecommendationResult = {
  source: "local" | "remote";
  /** Model name, only for a remote provider. */
  model: string | null;
  items: Recommendation[];
};
