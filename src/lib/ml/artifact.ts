/**
 * The trained artefact: what a model file contains, and how it is loaded.
 *
 * A model ships as static JSON in `public/models/`, next to the listening audio,
 * for the same reason: it is a build artefact, not server state. There is no
 * inference endpoint, no key, and no per-request cost — the browser fetches the
 * file once, softly, and if it is missing the product works exactly as before.
 *
 * ## Why the file is committed
 *
 * The weights are the output of `scripts/train-models.mjs`, which reads the
 * attempt log. Committing them means a reviewer can see the model change in a
 * diff, the deployment has no training step, and reproducing a model is one
 * command. It also means the file must be regenerated deliberately: a model
 * that silently retrains on every deploy is a model nobody can audit.
 */

import type { ModelName } from "./predict";
import type { TrainedModel } from "./model";

/** Re-exported so callers have one import for the artefact shape. */
export type { TrainedModel };

export type Artifact = {
  /** Which model this is; guards against loading the wrong file. */
  name: ModelName;
  /** Bumped whenever features or labels change shape. */
  version: number;
  /** Feature names, in the order the model's columns expect. */
  featureNames: string[];
  /** Human labels for the classes, for the admin panel. */
  classLabels: string[];
  model: TrainedModel;
  /** Honest measurement, written by the trainer. */
  evaluation: {
    /** Held-out accuracy, or null when there were too few rows. */
    accuracy: number | null;
    /** Majority-class share: what "doing nothing" scores. */
    baseline: number | null;
    rows: number;
    trainedAt: number;
  };
};

const CACHE = new Map<ModelName, Artifact | null>();
const INFLIGHT = new Map<ModelName, Promise<Artifact | null>>();

function isArtifact(value: unknown): value is Artifact {
  if (!value || typeof value !== "object") return false;

  const candidate = value as Partial<Artifact>;

  return (
    typeof candidate.name === "string" &&
    typeof candidate.version === "number" &&
    Array.isArray(candidate.featureNames) &&
    Array.isArray(candidate.classLabels) &&
    Boolean(candidate.model) &&
    Array.isArray(candidate.model?.weights) &&
    Array.isArray(candidate.model?.bias) &&
    Boolean(candidate.model?.scaler)
  );
}

/**
 * Load a model, or `null`.
 *
 * Every failure is a `null`: a missing file, a 404, malformed JSON, a version
 * mismatch. Models are an enhancement, and an enhancement that can break the
 * dashboard is a defect. The failure is remembered, so a missing model is not
 * re-requested on every render.
 */
export async function loadModel(name: ModelName): Promise<Artifact | null> {
  if (CACHE.has(name)) return CACHE.get(name) ?? null;

  const existing = INFLIGHT.get(name);

  if (existing) return existing;

  const promise = (async () => {
    try {
      const response = await fetch(`/models/${name}.json`, {
        cache: "force-cache",
      });

      if (!response.ok) {
        CACHE.set(name, null);
        return null;
      }

      const parsed: unknown = await response.json();

      if (!isArtifact(parsed) || parsed.name !== name) {
        CACHE.set(name, null);
        return null;
      }

      CACHE.set(name, parsed);

      return parsed;
    } catch {
      CACHE.set(name, null);

      return null;
    } finally {
      INFLIGHT.delete(name);
    }
  })();

  INFLIGHT.set(name, promise);

  return promise;
}

/** Test seam: forget what has been loaded. */
export function resetModelCache() {
  CACHE.clear();
  INFLIGHT.clear();
}
