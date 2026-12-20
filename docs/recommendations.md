# Recommendations and the model seam

The dashboard ends with a **Рекомендации** panel: up to three concrete next
steps, each with the number it was decided from. This document covers what it
recommends, how the pieces fit, and how to replace the baseline with a hosted
model without touching the UI.

## What ships

A deterministic rule engine, in `src/lib/recommend/`. It needs no service, no
key and no network, and it is the only recommender the product requires. A model
is an optional re-ranker on top, never a dependency.

Every card carries an `evidence` object — the counts behind the decision — so a
recommendation can always be justified to the student and debugged by us.

## The pieces

| File | Role |
| ---- | ---- |
| `types.ts` | `Recommendation`, `LearnerSignal`, the closed `kind` set |
| `signal.ts` | pure: papers + attempts + progress counts → `LearnerSignal` |
| `fromProgress.ts` | the only place that reads saved progress into the signal |
| `engine.ts` | `rankLocally` (the rules), `applyRemoteScores` (safe re-rank) |
| `provider.ts` | `getRecommendations`, the HTTP seam and its contract |
| `feedbackStore.ts` | verdict log (`rec-feedback` note slot), dismissals |
| `components/Recommendations/` | the panel and its card |

The split matters: `signal.ts` and `engine.ts` have no React and no storage, so
they run in Node and are covered by `npm run test:recommend`.

## What it recommends

Five kinds, in the order they win:

| Kind | When | Why it is productive |
| ---- | ---- | ---- |
| `start` | nothing checked, nothing answered | one untimed section is the shortest route to a first result |
| `resume` | answers typed, never checked | the work is already paid for; the missing step is the key |
| `drill` | a section's checked accuracy is below 65% | the section was measured weak, and re-drilling is the fix |
| `unseen` | a section never opened | the weakest suggestion — a gap, not evidence |
| `stretch` | overall accuracy ≥ 72% over ≥ 20 graded answers | the parts are solid enough for the timed paper to teach something |

Card titles carry their own identifying detail, because several papers share the
generic «Муниципальный этап ВсОШ» title: a `drill` / `unseen` card names its
section and paper level (`Раздел · 9 классы`), and a `stretch` card reads
`Пробник · {level} · {year}` so two timed papers never render as duplicate
rows. The recommendation `id` stays the paper id; only the display title
changed.

Rules that were deliberately not written down:

- **No "spend more time" card.** Time on site is not the metric; the product's
  orientation is productivity, so a card that rewards idling has no place here.
- **No timed paper on weak parts.** Sitting the clock on 40% accuracy produces a
  bad score and no lesson, so `stretch` has a hard confidence floor.
- **No card without a number.** Copy is generated from the evidence, never
  hand-written per section.
- **No XP for following advice.** XP comes only from checked work; a card that
  paid would turn the suggestion into the goal.

A fresh account gets exactly one card, not one per section: three equally valid
doors is not a recommendation.

## The signal

`LearnerSignal` is counts, ratios and timestamps only. It contains no answer
text, no keys, no username and no account id. That is what makes it safe to send
to a model, and it is asserted in the tests.

Per section it carries `answered` (what the student typed, from progress
snapshots), and `graded`/`correct`/`accuracy` (what the key said, from checked
runs). The two are separate on purpose: *not opened* and *opened and wrong* are
different problems with different fixes.

Unanswered questions count as wrong in `graded`, exactly as the check does.
Writing is excluded — it has no key, so it must not dilute accuracy.

Section attribution uses the attempt's `layout` when present and falls back to a
positional replay for older rows, because question ids restart at `1.1` in every
section.

## Replacing the engine with a model

Set one build-time variable:

```bash
VITE_PRAXIS_RECOMMEND_URL=https://model.example/praxis/rank
```

Request the panel sends:

```jsonc
{
  "signal": { /* LearnerSignal */ },
  "candidates": [ { "id": "municipal-2025-9:reading", "kind": "drill", "score": 0.63 } ]
}
```

Response it accepts:

```jsonc
{ "model": "praxis-ranker-v0", "ranked": [ { "id": "municipal-2025-9:reading", "score": 0.91 } ] }
```

The model may only **reorder the candidates it was given**. `applyRemoteScores`
drops unknown ids and clamps scores to `0…1`; `href`, `title` and `reason` stay
ours. So a bad model produces a mediocre shortlist, never a broken link or a
claim the app did not measure.

Failure is silent by design: a 2.5 s timeout, a non-2xx, a CORS error or
malformed JSON all fall back to the local order, and `source` stays `"local"`.
Recommendations are never a feature that can be off.

Use a proxy you control if the model needs a secret — a `VITE_` variable is
compiled into the public bundle.

## Feedback

`feedbackStore.ts` records one verdict per card shown: `useful`, `not-useful` or
`dismissed`, with the card's id, kind, score and timestamp. It is the smallest
log that can train or evaluate a ranker:

- no free text (it would collect prose and invite answers into a synced slot);
- bounded to the most recent 400 events, because the note slot is 32 KB;
- synced to the `rec-feedback` note slot, so it follows the account;
- merged by `id + verdict + timestamp`, so two devices both survive;
- the same verdict twice in a row on one card is dropped — a repeated press says
  nothing new, while a *different* verdict is a change of mind and is recorded.

A dismissal hides the card for a week (`DISMISS_MS`) and then expires. "Not now"
is not "never", and the UI says so rather than resurrecting the card early.

### In the admin panel

`GET /api/admin/metrics` returns a `recommendations` block: totals (events,
accounts, useful, not useful, dismissed, `usefulRate`) and a per-kind split. The
rate excludes dismissals on purpose — "not now" is not a verdict on the advice.
Orphaned logs for unknown accounts are dropped, the same rule the funnel uses.

The survey metrics (`deferred.nps`, `deferred.feedback`) stay
`{ available: false, reason: "needs-poll" }`. "Was this advice useful" judges a
suggestion; "would you recommend us" judges the product. They are not averaged
into one number, and neither is fabricated from behaviour.

## Tests

```bash
npm run test:recommend   # 35 cases: ranking, titles, dismissals, re-rank safety, signal hygiene
npm run test:metrics     # includes the feedback aggregation cases
npm run test:serverless  # feedback note slot → admin payload, orphan dropped
```

## What is not built

- A trained model. The seam exists; the training does not, and at beta volume
  there is nothing to train on that would beat the rules.
- Per-item mistake analysis. The signal is per section; going per question needs
  a content-keyed id the attempt row does not carry.
- An NPS prompt. It needs its own instrument and its own copy; the slot is
  reserved and honest about being empty.
