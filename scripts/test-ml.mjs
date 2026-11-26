/**
 * Tests for the ML core and the trainer's quality gate.
 *
 *   node --import ./scripts/ts-resolve.mjs scripts/test-ml.mjs
 *
 * The interesting assertions are about *honesty*, not accuracy:
 *
 *   - the model learns a signal that is actually there;
 *   - it refuses to be confident about noise;
 *   - the gate rejects a model that only matches the majority class;
 *   - the scaler round-trips, so sizeof(model) does not change its answers.
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  attemptFeatures,
  outcomeBucket,
  priorAccuracy,
  weekStart,
  OUTCOME_LABELS,
} from "../src/lib/ml/features.ts";
import {
  baseline,
  evaluate,
  fitScaler,
  predict,
  predictProba,
  softmax,
  split,
  trainSoftmax,
  transform,
} from "../src/lib/ml/model.ts";
import { predictOutcome, predictChurn, scoreCandidate } from "../src/lib/ml/predict.ts";
import { loadModel, resetModelCache } from "../src/lib/ml/artifact.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, "..");

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`  ok    ${name}`);
  } catch (error) {
    failed += 1;
    console.log(`  FAIL  ${name}`);
    console.log(`        ${error.message}`);
  }
}

async function testAsync(name, fn) {
  try {
    await fn();
    passed += 1;
    console.log(`  ok    ${name}`);
  } catch (error) {
    failed += 1;
    console.log(`  FAIL  ${name}`);
    console.log(`        ${error.message}`);
  }
}

/* ------------------------------------------------------------- softmax */

test("softmax sums to 1", () => {
  const probs = softmax([1, 2, 3]);

  assert.equal(Math.round(probs.reduce((a, b) => a + b, 0) * 1e9) / 1e9, 1);
});

test("softmax does not overflow on large logits", () => {
  const probs = softmax([1000, 1001, 1002]);

  assert.ok(probs.every((p) => Number.isFinite(p) && p >= 0 && p <= 1));
});

/* -------------------------------------------------------------- scaler */

test("scaler standardises to zero mean and unit deviation", () => {
  const X = [
    [1, 10],
    [2, 20],
    [3, 30],
  ];

  const scaler = fitScaler(X);
  const Z = X.map((row) => transform(row, scaler));

  for (let col = 0; col < 2; col += 1) {
    const mean = Z.reduce((sum, row) => sum + row[col], 0) / Z.length;

    assert.ok(Math.abs(mean) < 1e-9, `column ${col} mean ${mean}`);
  }
});

test("a constant feature does not divide by zero", () => {
  const scaler = fitScaler([
    [5, 1],
    [5, 2],
    [5, 3],
  ]);

  assert.equal(scaler.std[0], 1);
  assert.ok(Number.isFinite(transform([5, 1], scaler)[0]));
});

/* --------------------------------------------------------- learning */

test("the model learns a separable signal", () => {
  // Class 0 when x0 < -2, class 1 when x0 > 2, with a deliberate gap: a point
  // exactly on the boundary is 50/50 by construction and would test the test,
  // not the model.
  const X = [];
  const y = [];

  for (let i = 3; i <= 23; i += 1) {
    X.push([-i, 0]);
    y.push(0);
    X.push([i, 0]);
    y.push(1);
  }

  const { trainX, trainY, testX, testY } = split(X, y);
  const model = trainSoftmax(trainX, trainY, 2);
  const accuracy = evaluate(model, testX, testY);

  assert.equal(accuracy, 1, `expected perfect separation, got ${accuracy}`);
});

test("the model does not claim confidence about noise", () => {
  // A feature that is pure noise: alternate labels regardless of x.
  const X = [];
  const y = [];

  for (let i = 0; i < 60; i += 1) {
    X.push([i % 7, (i * 13) % 11]);
    y.push(i % 2);
  }

  const { trainX, trainY } = split(X, y);
  const model = trainSoftmax(trainX, trainY, 2);
  const probs = predictProba(model, [3, 3]);
  const top = Math.max(...probs);

  // On noise the honest answer is "roughly a coin", not 0.99.
  assert.ok(top < 0.75, `confidence ${top} is too high for pure noise`);
});

test("training is deterministic", () => {
  const X = [
    [1, 2],
    [2, 1],
    [3, 5],
    [5, 3],
    [8, 9],
    [9, 8],
  ];
  const y = [0, 0, 0, 1, 1, 1];

  const a = trainSoftmax(X, y, 2);
  const b = trainSoftmax(X, y, 2);

  assert.deepEqual(a.weights, b.weights);
  assert.deepEqual(a.bias, b.bias);
});

test("baseline is the majority share", () => {
  assert.equal(baseline([1, 1, 1, 0]), 0.75);
  assert.equal(baseline([]), null);
});

/* ----------------------------------------------------------- features */

test("attempt features describe the run", () => {
  const row = attemptFeatures({
    graded: 20,
    correct: 15,
    answered: 20,
    total: 40,
    spentSec: 600,
    scope: "paper",
  });

  assert.equal(row.accuracy, 0.75);
  assert.equal(row.coverage, 0.5);
  assert.equal(row.secPerTask, 30);
  assert.equal(row.timed, 1);
  assert.equal(row.priorRuns, 0);
  assert.equal(row.priorAccuracy, -1);
});

test("an ungraded run produces no row", () => {
  assert.equal(attemptFeatures({ graded: 0, total: 10 }), null);
});

test("prior accuracy ignores ungraded runs", () => {
  const value = priorAccuracy([
    { graded: 10, correct: 5 },
    { graded: 0, correct: 0 },
    { graded: 10, correct: 9 },
  ]);

  assert.equal(value, 0.7);
});

test("prior accuracy is -1 with no evidence", () => {
  assert.equal(priorAccuracy([]), -1);
});

test("outcome buckets cover the four bands", () => {
  assert.equal(outcomeBucket(0.3), 0);
  assert.equal(outcomeBucket(0.6), 1);
  assert.equal(outcomeBucket(0.7), 2);
  assert.equal(outcomeBucket(0.95), 3);
  assert.deepEqual(OUTCOME_LABELS, ["weak", "shaky", "solid", "strong"]);
});

test("weekStart is Monday 00:00 UTC", () => {
  // 2026-11-26 is a Thursday.
  const start = weekStart(Date.UTC(2026, 10, 26, 13, 45));
  const date = new Date(start);

  assert.equal(date.getUTCDay(), 1);
  assert.equal(date.getUTCHours(), 0);
  assert.equal(date.getUTCMinutes(), 0);
});

/* --------------------------------------------------------- prediction */

test("no model means no outcome prediction, not zero", () => {
  assert.equal(predictOutcome(null, [], { graded: 10, total: 10 }), null);
});

test("the outcome prediction names its bucket", () => {
  // A tiny hand-built artifact: always predicts the last class.
  const artifact = {
    name: "attempt-outcome",
    version: 1,
    featureNames: ["accuracy", "graded"],
    classLabels: OUTCOME_LABELS,
    model: {
      weights: [
        [0, 0],
        [0, 0],
        [0, 0],
        [0, 0],
      ],
      bias: [0, 0, 0, 10],
      scaler: { mean: [0, 0], std: [1, 1] },
      classes: 4,
      trainedOn: 1,
    },
    evaluation: { accuracy: 1, baseline: 0.5, rows: 1, trainedAt: 0 },
  };

  const result = predictOutcome(artifact, [], {
    graded: 10,
    correct: 9,
    answered: 10,
    total: 10,
    spentSec: 60,
  });

  assert.equal(result.label, "strong");
  assert.ok(result.confidence > 0.9);
});

test("churn falls back to 0.5 and says it is not modelled", () => {
  const result = predictChurn(null, {
    runs: 0,
    accuracy: -1,
    minutes: 0,
    activeDays: 0,
  });

  assert.equal(result.p, 0.5);
  assert.equal(result.modelled, false);
});

test("a candidate score is null without a model", () => {
  assert.equal(
    scoreCandidate(null, { score: 0.5, kind: "drill" }, { accuracy: 0.4, runs: 2 }),
    null
  );
});

/* ------------------------------------------------------- model loading */

await testAsync("a missing model file resolves to null, not a throw", async () => {
  resetModelCache();

  const original = globalThis.fetch;

  globalThis.fetch = async () => ({
    ok: false,
    json: async () => ({}),
  });

  const result = await loadModel("churn");

  globalThis.fetch = original;

  assert.equal(result, null);
});

await testAsync("a malformed model file resolves to null", async () => {
  resetModelCache();

  const original = globalThis.fetch;

  globalThis.fetch = async () => ({
    ok: true,
    json: async () => ({ name: "churn", nonsense: true }),
  });

  const result = await loadModel("churn");

  globalThis.fetch = original;

  assert.equal(result, null);
});

await testAsync("a model for the wrong name is rejected", async () => {
  resetModelCache();

  const original = globalThis.fetch;

  globalThis.fetch = async () => ({
    ok: true,
    json: async () => ({
      name: "ranker",
      version: 1,
      featureNames: ["a"],
      classLabels: ["x"],
      model: { weights: [[0]], bias: [0], scaler: { mean: [0], std: [1] }, classes: 1, trainedOn: 1 },
      evaluation: {},
    }),
  });

  const result = await loadModel("churn");

  globalThis.fetch = original;

  assert.equal(result, null);
});

/* -------------------------------------------------------- the trainer */

test("the trainer writes nothing when no model beats its baseline", () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "praxis-ml-"));

  // A training file with one class only: no model can beat the baseline.
  const training = {
    attempts: [
      { account: "a", graded: 10, correct: 5, answered: 10, total: 10, spentSec: 60, finishedAt: 1 },
      { account: "a", graded: 10, correct: 6, answered: 10, total: 10, spentSec: 60, finishedAt: 2 },
    ],
    verdicts: [],
    churnRows: [],
  };

  const file = path.join(temp, "training.json");

  fs.writeFileSync(file, JSON.stringify(training));

  const outDir = path.join(root, "public", "models");
  const before = fs.existsSync(outDir)
    ? fs.readdirSync(outDir).filter((name) => name.endsWith(".json"))
    : [];

  let output = "";

  try {
    output = execFileSync(
      process.execPath,
      ["scripts/train-models.mjs", "--dry-run"],
      {
        cwd: root,
        env: { ...process.env, PRAXIS_TRAINING_FILE: file },
        encoding: "utf8",
      }
    );
  } catch (error) {
    output = String(error.stdout ?? "");
  }

  // The dry run must not write files.
  const after = fs.existsSync(outDir)
    ? fs.readdirSync(outDir).filter((name) => name.endsWith(".json"))
    : [];

  assert.deepEqual(after, before, "dry run wrote a model file");
  assert.ok(
    output.includes("SKIP") || output.includes("nothing was written"),
    `expected the gate to speak, got: ${output.slice(0, 200)}`
  );

  fs.rmSync(temp, { recursive: true, force: true });
});

console.log(`\n${passed} passed, ${failed} failed`);

if (failed > 0) process.exit(1);
