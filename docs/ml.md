# Models

Three small models, trained from Praxis's own records, that make the product's
suggestions slightly better than fixed rules once there is enough data to learn
from. At closed-beta volume there usually is not, and the honest state of this
directory is that **nothing ships**: the trainer measured the data, found it
insufficient, and wrote no files. That is the designed outcome, not a failure.

- [What the three models predict](#what-the-three-models-predict)
- [Why logistic regression](#why-logistic-regression)
- [The quality gate](#the-quality-gate)
- [Where the files live, and how they are loaded](#where-the-files-live-and-how-they-are-loaded)
- [How each model is wired into the product](#how-each-model-is-wired-into-the-product)
- [Training](#training)
- [The privacy boundary](#the-privacy-boundary)
- [Current state](#current-state)

## What the three models predict

| model             | one row is                     | label                          | answers                                      |
| ----------------- | ------------------------------ | ------------------------------ | -------------------------------------------- |
| `attempt-outcome` | one checked run                | `weak / shaky / solid / strong` | "how will the next run on this section go?"   |
| `churn`           | one account-week               | `churn / return`               | "will this account work again next week?"     |
| `ranker`          | one recommendation verdict     | `not-useful / useful`          | "which of these cards is worth showing?"      |

The features are in `src/lib/ml/features.ts`. They are counts, ratios and
durations — `graded`, `correct`, `accuracy`, `coverage`, seconds per task,
whether the run was timed, how many runs preceded it, and the running accuracy
before it. There is no username, no account id, no answer text and no timestamp
used as identity.

`attempt-outcome` is bucketed rather than regressed on purpose. With a few dozen
rows, a continuous prediction would imply a precision the data cannot support,
and the four bands map exactly onto the four things a recommendation card can
say.

## Why logistic regression

Multinomial logistic regression, trained by gradient descent, in
`src/lib/ml/model.ts`. No dependencies, no framework, no build step.

The reason is the volume. There are tens of attempts, not millions. A network
with hidden layers would fit noise and produce confident nonsense. Logistic
regression is the right ceiling for this much data:

- few parameters, so it cannot memorise the training set;
- L2 regularisation keeps it near-uniform when the signal is weak, which is the
  honest answer;
- it trains in milliseconds and is inspectable coefficient by coefficient;
- **deterministic** — zero initialisation, no shuffling, no random seed. The
  same rows always produce the same weights, so a committed model is reviewable
  in a diff.

`predictProba` subtracts the maximum logit before exponentiating, so a large
weight cannot overflow `Math.exp`.

## The quality gate

A trained model is only written to `public/models/` if it clears two conditions
(`gate()` in `scripts/train-models.mjs`):

1. **It has a held-out score.** `split()` holds out every third row. If there
   are too few rows, or the training half has only one class, the test set is
   empty — and a model with no held-out rows has been *fitted*, not *measured*.
   Its training accuracy is the one number guaranteed to look good and mean
   nothing.
2. **It beats its majority-class baseline.** Predicting the most common label
   every time already scores the baseline. A model that merely matches it has
   learned nothing and costs a download.

A model that fails either condition is not written at all. The product then runs
on the deterministic recommendation engine it always had, unchanged. This is the
central design decision: **a missing model is an absence; a bad model is an
active wrong answer.** The first is safe, the second is not.

The trainer prints its reasoning either way:

```
attempt-outcome  rows    9 · held-out — · baseline 100% · SKIP — no held-out score (9 rows: need several rows and at least two classes)

No model beats its baseline yet, so nothing was written.
```

## Where the files live, and how they are loaded

Models are **static JSON**, not a service. They live in `public/models/` and ship
with the app, exactly like the listening audio: Vite copies `public/` into
`dist/`, and every host serves them from its CDN. There is no inference
endpoint, no API key and no per-request cost.

`src/lib/ml/artifact.ts` loads a file once and memoises it, including the
failures. Every failure — a 404, malformed JSON, a mismatched `name`, an offline
browser — resolves to `null`, never a throw. A model is an enhancement, and an
enhancement that can break the dashboard is a defect.

The file carries its own `scaler`. Inference that used a different scaling from
training would give different answers on identical input, so a model without its
scaler is rejected at load.

## How each model is wired into the product

None of the three can invent anything. Each has a fallback that is used when the
file is absent, which at beta volume is always.

**`ranker`** — `src/lib/recommend/provider.ts`. The local engine
(`rankLocally`) always builds the candidate list. `askLocalModel` then scores
those candidates with `scoreCandidate` and reorders them through
`applyRemoteScores`, the same function the hosted-model seam uses. That function
drops any id the engine did not propose and keeps the original `href`, `title`
and `reason`. A model can make a mediocre shortlist; it cannot break a link or
change a claim.

This is the *second* preference source, tried after the hosted model
(`VITE_PRAXIS_RECOMMEND_URL`) and before the local order. All three paths end in
the same place: a permutation of cards the engine already chose.

**`attempt-outcome`** — advisory only, via `predictOutcome`. It is available for
wording and ordering, but the recommender still requires the hard evidence
(`graded >= 20`, `accuracy >= 0.72`) before it will offer a `stretch` card. A
probabilistic guess must never outrank a measurement.

**`churn`** — `predictChurn` returns `{ p, modelled }`. The `modelled` flag
exists so an admin reading a number can tell whether a model said it or whether
the product had nothing to say. Without a file it is `{ p: 0.5, modelled: false }`
— explicitly "unknown", never a confident "will churn".

The admin page shows all three under **Модели**: held-out, baseline and rows per
model, or `не обучена` when there is no file. Numbers, no prose.

## Training

```bash
npm run train:models -- --from-db --dry-run   # measure, write nothing
npm run train:models -- --from-db             # write public/models/*.json
npm run train:models                          # read data/training.json
```

`--from-db` reads `server/data/praxis.sqlite`: the `attempts` note slot, the
`rec-feedback` slot, and the account-week aggregation. The default path reads
`data/training.json`, which is the shape a deployment can export without handing
over a database:

```json
{
  "attempts": [{ "account": "…", "graded": 45, "correct": 31, "answered": 45,
                 "total": 45, "spentSec": 2700, "scope": "paper",
                 "finishedAt": 1730000000000 }],
  "verdicts": [{ "account": "…", "kind": "drill", "score": 0.71,
                 "verdict": "useful", "at": 1730000000000 }],
  "churnRows": [{ "account": "…", "weekStart": 1730000000000, "runs": 3,
                  "accuracy": 0.68, "minutes": 45, "activeDays": 2,
                  "returned": true }]
}
```

`PRAXIS_TRAINING_FILE=/path/to.json` overrides the default location.

Regenerate after a meaningful amount of new data, then commit the file. Do not
wire training into a deploy: a model that silently retrains on every push is a
model nobody can audit.

### Two labels that are easy to get wrong

**Churn.** "Did they return next week" is only knowable while next week is
inside the data. Beyond the last observed week, silence means the export ended,
not that the student left. `read-training-data.mjs` drops those rows rather than
labelling them churn — otherwise the model learns that the calendar causes
attrition.

**Attempt outcome.** Each attempt is predicted from the attempts *before* it.
Splitting by attempt at random would leak the answer, because one account's
nearby runs are almost identical; the model would learn the student, not the
pattern.

### Tests

```bash
npm run test:ml
```

22 cases in `scripts/test-ml.mjs`. They are mostly about honesty: the model must
learn a signal that is genuinely there, must *not* be confident about noise
(confidence stays under 0.75 on random labels), must reject malformed artefacts,
and the trainer must write nothing when no model beats its baseline.

## The privacy boundary

The training data stays on the machine that produced it (`data/` is ignored by
git). Only the model — a few hundred numbers — is committed. The weights encode
co-occurrence, not identities: there is no per-account parameter anywhere in the
design, so a committed model cannot reveal that a particular student is weak at
listening.

Inference runs in the browser against a static file. No attempt, answer or
signal is ever sent to a model server by the bundled path. The optional hosted
seam sends only the aggregate signal from `src/lib/recommend/signal.ts` —
counts, ratios and timestamps.

## Current state

At the time of writing the local database holds 9 checked runs across 2 accounts,
all in one accuracy bucket. The trainer therefore skips every model, correctly:
there is no held-out set and no signal to beat a constant with. `public/models/`
is empty.

This is the expected shape of a beta. The pipeline is complete and tested; it
will produce a model the first time there are enough varied runs to measure one.
Do not lower the gate to make a file appear — a model that ships because someone
wanted to see a file is exactly the model that should not ship.
