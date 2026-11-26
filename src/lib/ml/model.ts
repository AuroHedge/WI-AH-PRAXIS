/**
 * The models themselves: softmax regression, trained by gradient descent.
 *
 * ## Why this and not something grander
 *
 * At beta volume there are tens of attempts, not millions. A neural network
 * would fit noise and produce confident nonsense. Multinomial logistic
 * regression is the right ceiling for this much data: it has few parameters,
 * it trains in milliseconds, it is inspectable coefficient by coefficient, and
 * it degrades gracefully — an undertrained row produces a near-uniform
 * distribution rather than a wild guess.
 *
 * It is also *real* machine learning: a loss function, gradients, an optimiser,
 * held-out evaluation. The difference between this and a rule engine is that
 * nobody wrote down the weights; the data did.
 *
 * ## Determinism
 *
 * No randomness anywhere — initialisation is zero, so a training run on the
 * same rows always produces the same weights. That is what makes the committed
 * model file reviewable in a diff.
 */

const MAX_ITERATIONS = 2000;
const LEARNING_RATE = 0.35;
const L2 = 0.01;

/** Feature rows: a matrix of numbers, every row the same length. */
export type Matrix = number[][];

export type Scaler = { mean: number[]; std: number[] };

export type TrainedModel = {
  weights: Matrix;
  bias: number[];
  scaler: Scaler;
  classes: number;
  trainedOn: number;
};

function zeros(rows: number, cols: number): Matrix {
  return Array.from({ length: rows }, () => new Array<number>(cols).fill(0));
}

/** Stable softmax: subtract the max so `exp` cannot overflow. */
export function softmax(logits: number[]): number[] {
  const max = Math.max(...logits);
  const exps = logits.map((value) => Math.exp(value - max));
  const sum = exps.reduce((total, value) => total + value, 0);

  return exps.map((value) => value / sum);
}

/**
 * Standardise features with the training set's own mean and deviation.
 *
 * Stored inside the model, because inference must use the *same* scaling as
 * training. A model file without its scaler is not a model, it is a set of
 * numbers that will quietly give different answers on the same input.
 */
export function fitScaler(X: Matrix): Scaler {
  const n = X.length;
  const d = X[0]?.length ?? 0;

  if (n === 0 || d === 0) return { mean: [], std: [] };

  const mean = new Array<number>(d).fill(0);

  for (const row of X) {
    for (let i = 0; i < d; i += 1) mean[i] += row[i];
  }

  for (let i = 0; i < d; i += 1) mean[i] /= n;

  const std = new Array<number>(d).fill(0);

  for (const row of X) {
    for (let i = 0; i < d; i += 1) std[i] += (row[i] - mean[i]) ** 2;
  }

  for (let i = 0; i < d; i += 1) {
    const value = Math.sqrt(std[i] / n);

    // A constant column carries no information and would divide by zero.
    std[i] = value > 1e-9 ? value : 1;
  }

  return { mean, std };
}

export function transform(row: number[], scaler: Scaler): number[] {
  return row.map((value, i) => (value - scaler.mean[i]) / scaler.std[i]);
}

/**
 * Train multinomial logistic regression.
 *
 * @param X        feature rows (already numeric)
 * @param y        integer class labels, `0 … classes-1`
 * @param classes  number of classes
 */
export function trainSoftmax(
  X: Matrix,
  y: number[],
  classes: number
): TrainedModel {
  if (X.length === 0) throw new Error("trainSoftmax: no rows");

  const d = X[0].length;
  const scaler = fitScaler(X);
  const Z = X.map((row) => transform(row, scaler));

  const weights = zeros(classes, d);
  const bias = new Array<number>(classes).fill(0);

  const n = Z.length;

  for (let iteration = 0; iteration < MAX_ITERATIONS; iteration += 1) {
    const gradW = zeros(classes, d);
    const gradB = new Array<number>(classes).fill(0);

    for (let row = 0; row < n; row += 1) {
      const logits = new Array<number>(classes).fill(0);

      for (let c = 0; c < classes; c += 1) {
        let sum = bias[c];

        for (let i = 0; i < d; i += 1) sum += weights[c][i] * Z[row][i];

        logits[c] = sum;
      }

      const probs = softmax(logits);

      for (let c = 0; c < classes; c += 1) {
        const error = probs[c] - (y[row] === c ? 1 : 0);

        gradB[c] += error;

        for (let i = 0; i < d; i += 1) gradW[c][i] += error * Z[row][i];
      }
    }

    for (let c = 0; c < classes; c += 1) {
      bias[c] -= (LEARNING_RATE * gradB[c]) / n;

      for (let i = 0; i < d; i += 1) {
        // L2 pulls every weight toward zero: with this little data the model
        // must be discouraged from finding a perfect fit.
        weights[c][i] -=
          LEARNING_RATE * (gradW[c][i] / n + L2 * weights[c][i]);
      }
    }
  }

  return {
    weights,
    bias,
    scaler,
    classes,
    trainedOn: n,
  };
}

/** Class probabilities for one raw feature row. */
export function predictProba(model: TrainedModel, row: number[]): number[] {
  const z = transform(row, model.scaler);
  const logits = model.weights.map((classWeights, c) => {
    let sum = model.bias[c];

    for (let i = 0; i < z.length; i += 1) sum += classWeights[i] * z[i];

    return sum;
  });

  return softmax(logits);
}

/** The most likely class index. */
export function predict(model: TrainedModel, row: number[]): number {
  const probs = predictProba(model, row);

  let best = 0;

  for (let i = 1; i < probs.length; i += 1) {
    if (probs[i] > probs[best]) best = i;
  }

  return best;
}

/**
 * Accuracy on a held-out set.
 *
 * Reported with every trained model, because "trained" without a number is a
 * claim, not a result. `null` when there is nothing to evaluate on.
 */
export function evaluate(
  model: TrainedModel,
  X: Matrix,
  y: number[]
): number | null {
  if (X.length === 0) return null;

  let hits = 0;

  for (let i = 0; i < X.length; i += 1) {
    if (predict(model, X[i]) === y[i]) hits += 1;
  }

  return hits / X.length;
}

export type Split = {
  trainX: Matrix;
  trainY: number[];
  testX: Matrix;
  testY: number[];
};

/**
 * A deterministic split that keeps the class balance.
 *
 * Every third row is held out. Not random, because a model whose quality
 * changes between runs cannot be reviewed; and strided rather than sliced so a
 * chronological input does not put all the recent behaviour on one side.
 */
export function split(X: Matrix, y: number[]): Split {
  const trainX: Matrix = [];
  const trainY: number[] = [];
  const testX: Matrix = [];
  const testY: number[] = [];

  for (let i = 0; i < X.length; i += 1) {
    if (i % 3 === 2) {
      testX.push(X[i]);
      testY.push(y[i]);
    } else {
      trainX.push(X[i]);
      trainY.push(y[i]);
    }
  }

  // A split that leaves a class out of training would be measuring the wrong
  // thing; fall back to training on everything and reporting no test score.
  const trainClasses = new Set(trainY);

  if (trainX.length < 3 || trainClasses.size < 2) {
    return { trainX: X, trainY: y, testX: [], testY: [] };
  }

  return { trainX, trainY, testX, testY };
}

/** Majority-class share: the bar any model must clear to be worth shipping. */
export function baseline(y: number[]): number | null {
  if (y.length === 0) return null;

  const counts = new Map<number, number>();

  for (const label of y) counts.set(label, (counts.get(label) ?? 0) + 1);

  return Math.max(...counts.values()) / y.length;
}
