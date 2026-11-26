/**
 * Read the local SQLite into the training shape `scripts/train-models.mjs`
 * expects. Kept separate so the trainer can also read a JSON export produced
 * somewhere without database access.
 *
 * The output deliberately keys attempts by **username**, not by user id, so a
 * training file can be shared without the id column. That is still personal
 * data, which is why the export stays out of git (see `data/` in .gitignore)
 * while the *model* — a few hundred numbers — is committed.
 */
import { DatabaseSync } from "node:sqlite";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));

const WEEK = 7 * 86_400_000;
const DAY = 86_400_000;

function weekStartOf(time) {
  const date = new Date(time);
  const day = date.getUTCDay();
  const offset = (day + 6) % 7;

  return Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate() - offset
  );
}

export function readTrainingData(dbPath) {
  const file = dbPath ?? path.join(here, "..", "..", "server", "data", "praxis.sqlite");
  const db = new DatabaseSync(file);

  const users = new Map(
    db
      .prepare("SELECT id, username_key FROM users")
      .all()
      .map((row) => [row.id, row.username_key])
  );

  /* ---- attempts: one row per checked run ---- */
  const attempts = [];

  for (const row of db.prepare("SELECT user_id, data FROM notes WHERE slot = 'attempts'").all()) {
    const account = users.get(row.user_id) ?? null;

    if (!account) continue;

    let parsed;

    try {
      parsed = JSON.parse(row.data);
    } catch {
      continue;
    }

    const list = Array.isArray(parsed) ? parsed : parsed?.attempts ?? [];

    for (const attempt of list) {
      if (!attempt || typeof attempt !== "object") continue;

      attempts.push({
        account,
        paperId: attempt.paperId ?? "",
        scope: attempt.scope ?? "practice",
        graded: Number(attempt.graded) || 0,
        correct: Number(attempt.correct) || 0,
        answered: Number(attempt.answered) || 0,
        total: Number(attempt.total) || 0,
        spentSec: Number(attempt.spentSec) || 0,
        finishedAt: Number(attempt.finishedAt) || 0,
      });
    }
  }

  /* ---- verdicts: the recommendation feedback log ---- */
  const verdicts = [];

  for (const row of db.prepare("SELECT user_id, data FROM notes WHERE slot = 'rec-feedback'").all()) {
    const account = users.get(row.user_id) ?? null;

    let parsed;

    try {
      parsed = JSON.parse(row.data);
    } catch {
      continue;
    }

    const list = Array.isArray(parsed) ? parsed : parsed?.events ?? [];

    for (const event of list) {
      if (!event || typeof event !== "object") continue;

      verdicts.push({
        account,
        id: event.id ?? "",
        kind: event.kind ?? "",
        score: Number(event.score) || 0,
        verdict: event.verdict ?? "",
        at: Number(event.at) || 0,
      });
    }
  }

  /* ---- churn rows: per account-week, with a next-week label ---- */

  const byAccountWeek = new Map();

  for (const attempt of attempts) {
    if (attempt.graded === 0 || !attempt.finishedAt) continue;

    const account = attempt.account;
    const start = weekStartOf(attempt.finishedAt);
    const key = `${account}|${start}`;

    const bucket = byAccountWeek.get(key) ?? {
      account,
      weekStart: start,
      runs: 0,
      correct: 0,
      graded: 0,
      spentSec: 0,
      days: new Set(),
    };

    bucket.runs += 1;
    bucket.correct += attempt.correct;
    bucket.graded += attempt.graded;
    bucket.spentSec += attempt.spentSec;
    bucket.days.add(Math.floor(attempt.finishedAt / DAY));

    byAccountWeek.set(key, bucket);
  }

  const accounts = new Map();

  for (const bucket of byAccountWeek.values()) {
    const list = accounts.get(bucket.account) ?? [];
    list.push(bucket);
    accounts.set(bucket.account, list);
  }

  /**
   * The window we can actually observe.
   *
   * A label "did they return next week" is only knowable while next week is
   * inside the data. Beyond the last week in the whole dataset, silence means
   * "the export ended", not "the student left" — and labelling that as churn
   * would teach the model that the calendar is a cause of leaving.
   */
  const allWeeks = [...byAccountWeek.values()].map((bucket) => bucket.weekStart);
  const lastObservedWeek = allWeeks.length ? Math.max(...allWeeks) : null;

  const churnRows = [];

  if (lastObservedWeek !== null) {
    for (const [account, list] of accounts) {
      const seen = new Set(list.map((bucket) => bucket.weekStart));

      for (const bucket of list) {
        const nextWeek = bucket.weekStart + WEEK;

        // Only weeks with an observable successor become rows.
        if (nextWeek > lastObservedWeek) continue;

        churnRows.push({
          account,
          weekStart: bucket.weekStart,
          runs: bucket.runs,
          accuracy: bucket.graded > 0 ? bucket.correct / bucket.graded : null,
          minutes: Math.round(bucket.spentSec / 60),
          activeDays: bucket.days.size,
          returned: seen.has(nextWeek),
        });
      }
    }
  }

  db.close();

  return { attempts, verdicts, churnRows };
}
