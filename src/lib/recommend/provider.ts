import type {
  LearnerSignal,
  Recommendation,
  RecommendationResult,
} from "./types";

import { applyRemoteScores, rankLocally } from "./engine";

/**
 * The integration seam for a hosted model.
 *
 * The local engine always produces the candidate list. A model is only ever
 * asked to *reorder* it, by returning `{ id, score }` pairs it was given. Three
 * properties follow from that, and they are the reason the seam is shaped this
 * way rather than "call a model, render its answer":
 *
 *   1. **No invented destinations.** `href`, `title` and `reason` are ours. A
 *      model cannot send a student to a URL, or claim a score the app did not
 *      measure.
 *   2. **No hard dependency.** If the endpoint is unset, slow, malformed or
 *      down, the panel renders the local ranking. Recommendations are never a
 *      feature that can be "off".
 *   3. **No answer data leaves.** The payload is the signal from `signal.ts`:
 *      counts, ratios and timestamps, no text, no keys, no identity.
 *
 * Configuration is a build-time env var, because the bundle runs in the
 * browser:
 *
 *   VITE_PRAXIS_RECOMMEND_URL=https://model.example/praxis/rank
 *
 * If the model needs a secret, point that variable at a proxy you control
 * instead of the model itself; a key in a Vite env var is a public key.
 *
 * Request:  POST { signal: LearnerSignal, candidates: [{ id, kind, score }] }
 * Response: { model?: string, ranked: [{ id: string, score: number }] }
 *
 * Anything else is ignored and the local order stands.
 */

const ENDPOINT = (import.meta.env?.VITE_PRAXIS_RECOMMEND_URL ?? "").trim();

/** Recommendation scoring is a nicety; it may not hold the dashboard. */
const TIMEOUT_MS = 2500;

export function remoteConfigured() {
  return ENDPOINT.length > 0;
}

type RemoteAnswer = {
  model?: unknown;
  ranked?: unknown;
};

function readRanked(value: unknown): Array<{ id: string; score: number }> {
  if (!Array.isArray(value)) return [];

  return value.flatMap((row) => {
    if (!row || typeof row !== "object") return [];

    const entry = row as { id?: unknown; score?: unknown };

    if (typeof entry.id !== "string") return [];
    if (typeof entry.score !== "number" || !Number.isFinite(entry.score)) {
      return [];
    }

    return [{ id: entry.id, score: entry.score }];
  });
}

async function askRemote(
  signal: LearnerSignal,
  candidates: Recommendation[]
): Promise<{ model: string | null; ranked: Array<{ id: string; score: number }> } | null> {
  if (!remoteConfigured() || candidates.length === 0) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "omit",
      signal: controller.signal,
      body: JSON.stringify({
        signal,
        // Only what the model needs to choose between the cards we already
        // decided are legitimate next steps.
        candidates: candidates.map((item) => ({
          id: item.id,
          kind: item.kind,
          score: item.score,
        })),
      }),
    });

    if (!response.ok) return null;

    const body = (await response.json()) as RemoteAnswer;
    const ranked = readRanked(body?.ranked);

    if (ranked.length === 0) return null;

    return {
      model: typeof body?.model === "string" ? body.model : null,
      ranked,
    };
  } catch {
    // Timeout, CORS, offline, 500, garbage JSON: the local ranking is correct
    // on its own, so there is nothing to report and nothing to retry.
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Recommendations for one account: local candidates, optionally re-ranked.
 *
 * Pure with respect to storage — the caller passes the signal in. The remote
 * call is the only side effect, and it is optional.
 */
export async function getRecommendations(
  signal: LearnerSignal,
  dismissed: Record<string, number> = {},
  now = Date.now()
): Promise<RecommendationResult> {
  const candidates = rankLocally(signal, dismissed, now);

  if (candidates.length === 0 || !remoteConfigured()) {
    return { source: "local", model: null, items: candidates };
  }

  const remote = await askRemote(signal, candidates);

  if (!remote) {
    return { source: "local", model: null, items: candidates };
  }

  return {
    source: "remote",
    model: remote.model,
    items: applyRemoteScores(candidates, remote.ranked),
  };
}

/** Flatten the signal into a row suitable for export or model monitoring. */
export function featureRow(signal: LearnerSignal) {
  return {
    generatedAt: signal.generatedAt,
    runs: signal.overall.runs,
    graded: signal.overall.graded,
    correct: signal.overall.correct,
    accuracy: signal.overall.accuracy,
    daysActive: signal.overall.daysActive,
    focusMinutes: signal.focusMinutes,
    sections: signal.papers.flatMap((paper) =>
      paper.sections.map((section) => ({
        paper: paper.id,
        section: section.sectionId,
        answered: section.answered,
        total: section.total,
        runs: section.runs,
        accuracy: section.accuracy,
      }))
    ),
  };
}
