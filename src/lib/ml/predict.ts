/**
 * The three Praxis models, as contracts.
 *
 * Each model answers one question that the product actually needs answered, and
 * each has a named fallback for when it cannot. The fallbacks are not
 * decoration: at beta volume most of them will be in use, and a model that
 * silently returns 0 is worse than a rule that says "I do not know".
 *
 * | model            | question                                  | fallback          |
 * | ---------------- | ----------------------------------------- | ----------------- |
 * | attempt-outcome  | how will this run go?                      | no prediction     |
 * | churn            | will this account work next week?          | assume yes        |
 * | ranker           | which of these cards is worth showing?     | local score order |
 *
 * The first two are predictions about the future. The third is a preference
 * learned from verdicts. None of them is allowed to invent an answer that the
 * deterministic engine did not already compute — that rule lives in
 * `src/lib/recommend/engine.ts` and is what keeps a bad model from breaking a
 * page.
 */

import { attemptFeatures, outcomeBucket, OUTCOME_LABELS } from "./features";
import type { AttemptLike } from "./features";
import type { Artifact } from "./artifact";
import { predictProba } from "./model";

export type ModelName = "attempt-outcome" | "churn" | "ranker";

/**
 * Predict how a would-be run will go, from the account's history.
 *
 * Used to decide *whether to offer the timed paper* and, later, how loudly to
 * word a warning. It is deliberately advisory: the recommender still requires
 * the hard evidence (`graded >= 20`, `accuracy >= 0.72`) before a `stretch`
 * card, because a probabilistic guess must never outrank a measurement.
 *
 * Returns `null` when the model is absent or the account has no graded history:
 * "I cannot tell" is a real answer and must not be rounded to 0.
 */
export function predictOutcome(
  artifact: Artifact | null,
  history: AttemptLike[],
  candidate: AttemptLike
): { bucket: number; label: string; confidence: number } | null {
  if (!artifact) return null;

  // Features are computed as if the candidate run happened next.
  const features = attemptFeatures(candidate, history);

  if (!features) return null;

  const row = artifact.featureNames.map((name) =>
    Number((features as unknown as Record<string, number>)[name] ?? 0)
  );

  const probs = predictProba(artifact.model, row);

  let best = 0;

  for (let i = 1; i < probs.length; i += 1) {
    if (probs[i] > probs[best]) best = i;
  }

  return {
    bucket: best,
    label: OUTCOME_LABELS[best] ?? String(best),
    confidence: Math.round(probs[best] * 1000) / 1000,
  };
}

/** Convenience: the bucket the model expects for an accuracy value. */
export function bucketFor(accuracy: number) {
  return outcomeBucket(accuracy);
}

export type ChurnPrediction = {
  /** Probability the account produces a checked run next week, 0–1. */
  p: number;
  /** True when the number comes from the model rather than the fallback. */
  modelled: boolean;
};

/**
 * Probability that this account is still working next week.
 *
 * The fallback is `0.5` with `modelled: false`, not a confident "will churn".
 * An admin reading "70% will churn" should be able to see whether a model said
 * it or whether the product simply had nothing to say.
 */
export function predictChurn(
  artifact: Artifact | null,
  row: { runs: number; accuracy: number; minutes: number; activeDays: number }
): ChurnPrediction {
  if (!artifact) return { p: 0.5, modelled: false };

  const values = artifact.featureNames.map((name) => {
    if (name === "runs") return row.runs;
    if (name === "accuracy") return row.accuracy;
    if (name === "minutes") return row.minutes;
    if (name === "activeDays") return row.activeDays;

    return 0;
  });

  const probs = predictProba(artifact.model, values);

  return { p: Math.round(probs[1] * 1000) / 1000, modelled: true };
}

/**
 * Score one recommendation candidate.
 *
 * Same contract as `applyRemoteScores`: a number in `0…1`, and `null` when the
 * model cannot speak. The caller keeps the local order for `null`, so a model
 * can only reorder cards it understands.
 */
export function scoreCandidate(
  artifact: Artifact | null,
  candidate: { score: number; kind: string },
  account: { accuracy: number | null; runs: number }
): number | null {
  if (!artifact) return null;

  const kindOrder = ["start", "resume", "drill", "unseen", "stretch"];
  const kindAt = kindOrder.indexOf(candidate.kind);

  const values = artifact.featureNames.map((name) => {
    if (name === "cardScore") return candidate.score;
    if (name === "kindIndex")
      return kindAt === -1 ? 0 : kindAt / (kindOrder.length - 1);
    if (name === "accountAccuracy")
      return account.accuracy === null ? -1 : account.accuracy;
    if (name === "accountRuns") return Math.min(1, account.runs / 10);

    return 0;
  });

  const probs = predictProba(artifact.model, values);

  return Math.round(probs[1] * 1000) / 1000;
}
