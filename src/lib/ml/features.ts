/**
 * Feature extraction for the Praxis models.
 *
 * One row per *unit we care about*, built from records the product already
 * stores. Pure: no storage, no network, no React. That is what lets it run in
 * Node for training, in the browser for inference, and in the tests.
 *
 * ## The three models and their rows
 *
 *   attempt-outcome   one checked run → how well it went
 *   churn             one account-week → did they come back next week
 *   ranker            one (account, candidate) → was the advice judged useful
 *
 * They share this file because they share the hardest part: turning raw
 * timestamps and answers into numbers without leaking anything identifying.
 *
 * ## What is deliberately not a feature
 *
 * No username, no account id, no answer text, no timestamp-as-identity. The
 * features are counts, ratios and durations. A model that learned "account 17
 * is weak at listening" has learned nothing transferable and something we would
 * rather not store.
 */

const DAY = 86_400_000;
const WEEK = 7 * DAY;

/**
 * The fields a stored run exposes that matter here.
 *
 * Deliberately structural rather than importing the app's `Attempt` type: the
 * trainer reads these rows out of SQLite JSON, so a looser shape is honest about
 * what it actually trusts (nothing beyond numbers it has coerced).
 */
export type AttemptLike = {
  graded?: number;
  correct?: number;
  answered?: number;
  total?: number;
  spentSec?: number;
  finishedAt?: number;
  scope?: string;
  paperId?: string;
};

/** One run's feature vector, in `FEATURE_NAMES` order. */
export type AttemptFeatureRow = {
  graded: number;
  correct: number;
  accuracy: number;
  coverage: number;
  secPerTask: number;
  timed: number;
  priorRuns: number;
  priorAccuracy: number;
};

/** Monday 00:00 UTC of the week containing `time` — the metrics' week rule. */
export function weekStart(time: number): number {
  const date = new Date(time);
  const day = date.getUTCDay(); // 0 = Sunday
  const offset = (day + 6) % 7;
  const start = Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate() - offset
  );

  return start;
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;

  return Math.max(0, Math.min(1, value));
}

/**
 * One attempt's features.
 *
 * `attempt` is a stored run (see `src/lib/attemptStore.ts`): it has `graded`,
 * `correct`, `answered`, `total`, `spentSec`, `paperId`, `scope` and optionally
 * `results`. Everything below is derivable from those without reading answers.
 */
export function attemptFeatures(
  attempt: AttemptLike,
  history: AttemptLike[] = []
): AttemptFeatureRow | null {
  const graded = Math.max(0, Number(attempt.graded) || 0);
  const correct = Math.max(0, Number(attempt.correct) || 0);
  const answered = Math.max(0, Number(attempt.answered) || 0);
  const total = Math.max(0, Number(attempt.total) || 0);
  const spentSec = Math.max(0, Number(attempt.spentSec) || 0);

  if (graded === 0 || total === 0) return null;

  const isPractice = attempt.scope === "practice";

  // The features describe the run, not the student, so the same run always
  // produces the same row.
  return {
    graded,
    correct,
    accuracy: clamp01(correct / graded),
    /** How much of the section they attempted; blank ≠ wrong, but it is a fact. */
    coverage: clamp01(answered / total),
    /** Speed in seconds per graded task; a 45-task run in 14s is not real work. */
    secPerTask: graded > 0 ? Math.round((spentSec / graded) * 100) / 100 : 0,
    /** 0 for a practice drill, 1 for a timed full paper. */
    timed: isPractice ? 0 : 1,
    /** How many runs this account had already done. */
    priorRuns: Math.max(0, history.length),
    /**
     * Running accuracy before this run. `-1` means there was no prior evidence,
     * which the model must treat as its own case rather than as 0%.
     */
    priorAccuracy: priorAccuracy(history),
  };
}

/** Mean accuracy of the graded runs in `history`, or -1 when there are none. */
export function priorAccuracy(history: AttemptLike[]): number {
  // Only a *graded* run is evidence. Requiring `total` as well would throw away
  // a legitimate run whose section length was not recorded, which is a gap in
  // the data, not a lack of evidence.
  const usable = history.filter((attempt) => Number(attempt.graded) > 0);

  if (usable.length === 0) return -1;

  return clamp01(
    usable.reduce(
      (sum, attempt) => sum + Number(attempt.correct) / Number(attempt.graded),
      0
    ) / usable.length
  );
}

/**
 * Label for the attempt-outcome model: the run's accuracy, bucketed.
 *
 * Buckets rather than a regression, because at beta volume a continuous target
 * invites false precision. Four bands map to the four things a recommendation
 * can say: weak (<0.5), shaky (<0.65), solid (<0.8), strong.
 */
export function outcomeBucket(accuracy: number): number {
  if (accuracy < 0.5) return 0;
  if (accuracy < 0.65) return 1;
  if (accuracy < 0.8) return 2;

  return 3;
}

export const OUTCOME_LABELS = ["weak", "shaky", "solid", "strong"];

/** One account-week's features, for the churn model. */
export type WeekFeatureRow = {
  weekStart: number;
  runs: number;
  accuracy: number;
  minutes: number;
  activeDays: number;
  accountsActive: number;
};

/**
 * One account-week's features, for the churn model.
 *
 * The label is "did this account produce any checked run in the *following*
 * week". That is the only definition of retention the product actually cares
 * about — a login without work is not a returning student.
 */
export function weekFeatures(input: {
  weekStart: number;
  runs: AttemptLike[];
  accountsActive: number;
}): WeekFeatureRow {
  const { weekStart: start, runs, accountsActive } = input;

  const gradedRuns = runs.filter((run) => Number(run.graded) > 0);
  const correct = gradedRuns.reduce(
    (sum, run) => sum + (Number(run.correct) || 0),
    0
  );
  const graded = gradedRuns.reduce(
    (sum, run) => sum + (Number(run.graded) || 0),
    0
  );
  const spent = gradedRuns.reduce(
    (sum, run) => sum + (Number(run.spentSec) || 0),
    0
  );

  return {
    weekStart: start,
    runs: gradedRuns.length,
    accuracy: graded > 0 ? clamp01(correct / graded) : -1,
    minutes: Math.round(spent / 60),
    /** Distinct days in the week with any run: habit vs one long sitting. */
    activeDays: new Set(
      gradedRuns.map((run) =>
        Math.floor((Number(run.finishedAt) || start) / DAY)
      )
    ).size,
    /** How many accounts were active that week — a cohort-size effect. */
    accountsActive: Math.max(0, accountsActive),
  };
}

export type ChurnLabelRow = {
  weekStart: number;
  nextWeekStart: number;
  returned: boolean;
};

/**
 * Build account-week rows with their next-week label.
 *
 * Returns rows sorted by week, with any week whose successor is not covered by
 * the data dropped: an unknown label is not a negative label, and treating it
 * as "churned" would teach the model that the dataset ending is a churn event.
 */
export function churnRows(
  runsByWeek: Map<number, AttemptLike[]>,
  weeks: number[]
): ChurnLabelRow[] {
  const ordered = [...weeks].sort((a, b) => a - b);
  const rows: ChurnLabelRow[] = [];

  for (let index = 0; index < ordered.length - 1; index += 1) {
    const start = ordered[index];
    const next = ordered[index + 1];

    // Only a directly following week is a label we can trust.
    if (next - start !== WEEK) continue;

    const thisWeek = runsByWeek.get(start) ?? [];
    const nextWeek = runsByWeek.get(next) ?? [];

    if (thisWeek.length === 0) continue;

    // Accounts present in the row come from the caller; this returns the
    // aggregate and lets `trainChurn` attach the label per account.
    rows.push({
      weekStart: start,
      nextWeekStart: next,
      returned: nextWeek.length > 0,
    });
  }

  return rows;
}

/** One recommendation verdict, as the ranker sees it. */
export type VerdictEvent = {
  account?: string | null;
  kind?: string;
  score?: number;
  verdict?: string;
};

export type AccountSignal = {
  overallAccuracy?: number | null;
  runs?: number | null;
};

export type RankerRow = { features: number[]; label: number };

/**
 * The ranker's rows: one per *verdict*, not per card.
 *
 * A verdict is the label. The features are the card's own confidence plus the
 * account's history at the moment the card was shown, so the model learns
 * "advice of this kind, at this confidence, for a student in this state, tends
 * to be useful" — which is exactly the question `rankLocally` answers with
 * constants.
 */
export function rankerRows(
  events: VerdictEvent[],
  signalByAccount: (account: string) => AccountSignal | null
): RankerRow[] {
  return events
    .filter(
      (event) => event.verdict === "useful" || event.verdict === "not-useful"
    )
    .map((event) => {
      const signalKey = event.account ?? null;
      const signal = signalKey ? signalByAccount(signalKey) : null;

      return {
        // Feature vector, in a fixed order (see RANKER_FEATURES).
        features: [
          clamp01(Number(event.score) || 0),
          kindIndex(event.kind),
          signal ? clamp01(signal.overallAccuracy ?? 0) : -1,
          signal ? Math.min(1, (signal.runs ?? 0) / 10) : 0,
        ],
        /** 1 = useful, 0 = not useful. */
        label: event.verdict === "useful" ? 1 : 0,
      };
    });
}

export const RANKER_FEATURES = [
  "cardScore",
  "kindIndex",
  "accountAccuracy",
  "accountRuns",
];

const KIND_ORDER = ["start", "resume", "drill", "unseen", "stretch"];

function kindIndex(kind: string | undefined): number {
  const at = KIND_ORDER.indexOf(kind ?? "");

  return at === -1 ? 0 : at / (KIND_ORDER.length - 1);
}

export const FEATURE_NAMES = [
  "graded",
  "correct",
  "accuracy",
  "coverage",
  "secPerTask",
  "timed",
  "priorRuns",
  "priorAccuracy",
];
