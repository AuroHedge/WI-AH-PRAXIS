/**
 * Train the three Praxis models from the product's own records.
 *
 *   node scripts/train-models.mjs             # writes public/models/*.json
 *   node scripts/train-models.mjs --dry-run   # prints metrics, writes nothing
 *   node scripts/train-models.mjs --from-db   # read server/data/praxis.sqlite
 *
 * ## Inputs
 *
 * By default this reads a JSON export at `data/training.json`, which is what a
 * deployment can produce without handing over a database:
 *
 *   {
 *     "attempts": [ { account, paperId, scope, graded, correct, answered,
 *                     total, spentSec, finishedAt }, … ],
 *     "verdicts": [ { account, id, kind, score, verdict, at }, … ],
 *     "weeks":    [ { account, weekStart, runs, accuracy, minutes, activeDays }, … ]
 *   }
 *
 * `--from-db` builds the same shape from the local SQLite, which is what
 * development uses.
 *
 * ## What it prints
 *
 * Held-out accuracy and the majority-class baseline for each model. A model that
 * does not beat its baseline is still written, but its evaluation block says so
 * — and `docs/ml.md` explains why that is the honest outcome at beta volume.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, "..");
const outDir = path.join(root, "public", "models");

const args = new Set(process.argv.slice(2));
const dryRun = args.has("--dry-run");
const fromDb = args.has("--from-db");

/* The ML core is TypeScript with extensionless imports, so it is loaded through
   the same resolve hook the recommendation tests use:
     node --import ./scripts/ts-resolve.mjs scripts/train-models.mjs
   Importing it here makes the script self-sufficient either way. */
await import("./ts-resolve.mjs");
const features = await import("../src/lib/ml/features.ts");
const model = await import("../src/lib/ml/model.ts");

/* ---------------------------------------------------------------- data */

function loadFromJson() {
  const file =
    process.env.PRAXIS_TRAINING_FILE ?? path.join(root, "data", "training.json");

  if (!fs.existsSync(file)) {
    throw new Error(
      `${path.relative(root, file)} not found. Run with --from-db, or export it first.`
    );
  }

  return JSON.parse(fs.readFileSync(file, "utf8"));
}

const data = fromDb ? await readFromDb() : loadFromJson();

async function readFromDb() {
  const module = await import("./lib/read-training-data.mjs");

  return module.readTrainingData();
}

const attempts = Array.isArray(data.attempts) ? data.attempts : [];
const verdicts = Array.isArray(data.verdicts) ? data.verdicts : [];

/* --------------------------------------------------- attempt outcomes */

function trainOutcome() {
  /* One row per *account history prefix*: each attempt is predicted from the
     attempts before it. Splitting by attempt (rather than by account) would
     leak the answer — the same account's nearby runs are almost identical. */
  const byAccount = new Map();

  for (const attempt of attempts) {
    const key = attempt.account ?? "unknown";
    const list = byAccount.get(key) ?? [];
    list.push(attempt);
    byAccount.set(key, list);
  }

  const X = [];
  const y = [];

  for (const list of byAccount.values()) {
    const ordered = [...list].sort(
      (a, b) => (a.finishedAt ?? 0) - (b.finishedAt ?? 0)
    );

    const history = [];

    for (const attempt of ordered) {
      const row = features.attemptFeatures(attempt, history);

      if (row) {
        X.push(features.FEATURE_NAMES.map((name) => Number(row[name])));
        y.push(features.outcomeBucket(row.accuracy));
      }

      history.push(attempt);
    }
  }

  if (X.length === 0) return null;

  const { trainX, trainY, testX, testY } = model.split(X, y);
  const trained = model.trainSoftmax(trainX, trainY, 4);

  return {
    name: "attempt-outcome",
    featureNames: features.FEATURE_NAMES,
    classLabels: features.OUTCOME_LABELS,
    model: trained,
    evaluation: {
      accuracy: model.evaluate(trained, testX, testY),
      baseline: model.baseline(testY.length ? testY : trainY),
      rows: X.length,
      trainedAt: Date.now(),
    },
  };
}

/* -------------------------------------------------------------- churn */

function trainChurn() {
  /* The churn rows arrive pre-aggregated per account-week: the export is
     generated where the accounts are known, because the browser must not learn
     who came back. Each row's label is whether that account had a run in the
     following week. */
  const rows = Array.isArray(data.churnRows) ? data.churnRows : [];

  if (rows.length === 0) return null;

  const featureNames = ["runs", "accuracy", "minutes", "activeDays"];

  const X = rows.map((row) => [
    Number(row.runs) || 0,
    row.accuracy === null || row.accuracy === undefined ? -1 : Number(row.accuracy),
    Number(row.minutes) || 0,
    Number(row.activeDays) || 0,
  ]);

  const y = rows.map((row) => (row.returned ? 1 : 0));

  const { trainX, trainY, testX, testY } = model.split(X, y);

  if (new Set(trainY).size < 2) return null;

  const trained = model.trainSoftmax(trainX, trainY, 2);

  return {
    name: "churn",
    featureNames,
    classLabels: ["churn", "return"],
    model: trained,
    evaluation: {
      accuracy: model.evaluate(trained, testX, testY),
      baseline: model.baseline(testY.length ? testY : trainY),
      rows: rows.length,
      trainedAt: Date.now(),
    },
  };
}

/* ------------------------------------------------------------- ranker */

function trainRanker() {
  const usable = verdicts.filter(
    (event) => event.verdict === "useful" || event.verdict === "not-useful"
  );

  if (usable.length === 0) return null;

  /* The account features at the time of the card are not in the verdict log
     (it stores the card, not the student), so those two columns are filled with
     the "unknown" sentinel here. The trainer refuses to invent them, and the
     model is honest about having only two real signals. */
  const featureNames = ["cardScore", "kindIndex", "accountAccuracy", "accountRuns"];
  const kindOrder = ["start", "resume", "drill", "unseen", "stretch"];

  const X = usable.map((event) => {
    const at = kindOrder.indexOf(event.kind);

    return [
      Number(event.score) || 0,
      at === -1 ? 0 : at / (kindOrder.length - 1),
      -1,
      0,
    ];
  });

  const y = usable.map((event) => (event.verdict === "useful" ? 1 : 0));

  if (new Set(y).size < 2) return null;

  const { trainX, trainY, testX, testY } = model.split(X, y);

  if (new Set(trainY).size < 2) return null;

  const trained = model.trainSoftmax(trainX, trainY, 2);

  return {
    name: "ranker",
    featureNames,
    classLabels: ["not-useful", "useful"],
    model: trained,
    evaluation: {
      accuracy: model.evaluate(trained, testX, testY),
      baseline: model.baseline(testY.length ? testY : trainY),
      rows: usable.length,
      trainedAt: Date.now(),
    },
  };
}

/* ------------------------------------------------------------- write */

/* ------------------------------------------------------------- gates */

/**
 * Should this artifact ship?
 *
 * Two conditions, both non-negotiable:
 *
 *   1. **There must be a held-out score.** A model with no held-out rows has
 *      not been measured; it has been fitted. `split()` returns an empty test
 *      set when there are too few rows or only one class, and in that case the
 *      trainer's numbers describe the training data, which is the one number
 *      guaranteed to look good and mean nothing.
 *
 *   2. **It must beat the majority class.** Predicting "solid" every time
 *      scores the baseline. A model that scores the baseline has learned
 *      nothing and costs a download.
 *
 * A model that fails either gate is **not written**. The product then runs on
 * the rules it always had, which is the correct behaviour: a missing model is
 * an absence, while a bad model is an active wrong answer.
 */
function gate(artifact) {
  const { accuracy, baseline, rows } = artifact.evaluation;

  if (accuracy === null) {
    return {
      usable: false,
      reason: `no held-out score (${rows} rows: need several rows and at least two classes)`,
    };
  }

  if (baseline === null) {
    return { usable: false, reason: "no baseline to compare against" };
  }

  if (accuracy <= baseline) {
    return {
      usable: false,
      reason: `held-out ${Math.round(accuracy * 100)}% does not beat baseline ${Math.round(
        baseline * 100
      )}%`,
    };
  }

  return { usable: true, reason: "" };
}

const artifacts = [trainOutcome(), trainChurn(), trainRanker()].filter(Boolean);

if (artifacts.length === 0) {
  console.error("No model could be trained: there are no usable rows.");
  process.exit(1);
}

const pct = (value) => (value === null ? "—" : `${Math.round(value * 100)}%`);

const shippable = [];

for (const artifact of artifacts) {
  const { accuracy, baseline, rows } = artifact.evaluation;
  const decision = gate(artifact);

  const line = `${artifact.name.padEnd(16)} rows ${String(rows).padStart(4)} · held-out ${pct(
    accuracy
  )} · baseline ${pct(baseline)}`;

  if (decision.usable) {
    shippable.push(artifact);
    console.log(`${line} · SHIP`);
  } else {
    console.log(`${line} · SKIP — ${decision.reason}`);
  }
}

if (shippable.length === 0) {
  console.log(
    "\nNo model beats its baseline yet, so nothing was written.\n" +
      "That is the expected outcome at beta volume: there are too few checked\n" +
      "runs for a model to learn anything a rule does not already know.\n" +
      "The product falls back to the deterministic engine, unchanged."
  );

  process.exit(0);
}

if (dryRun) {
  console.log("\n--dry-run: nothing written.");
  process.exit(0);
}

fs.mkdirSync(outDir, { recursive: true });

for (const artifact of shippable) {
  const file = path.join(outDir, `${artifact.name}.json`);

  fs.writeFileSync(file, `${JSON.stringify(artifact, null, 2)}\n`, "utf8");

  console.log(`wrote ${path.relative(root, file)}`);
}
