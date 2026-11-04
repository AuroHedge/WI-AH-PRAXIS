import { useSyncExternalStore } from "react";

import { api } from "./api";

/**
 * Attempt history, one row per finished run.
 *
 * A row is what the history list and the answer review need, and nothing else:
 * the score, the clock, and the per-question verdicts. It does **not** keep the
 * full paper — a row has to fit the 32 KB note slot, which caps how many
 * attempts and how much per-question detail can live there.
 *
 * Two scopes, deliberately separate:
 *
 *   - `mock`     the whole paper against the clock (`/paper/:paperId`);
 *   - `practice` one section without a timer (`/practice/:paperId/:sectionId`).
 *
 * History is listed per paper *and* per scope, because "how am I doing in the
 * mock" and "how am I doing in this section" are different questions.
 */

const KEY = "praxis-attempts-v1";
const SLOT = "attempts";

/**
 * Rows kept per scope. Older runs fall off the end.
 *
 * These are *ceilings*, not guarantees: `trimToBudget` also drops the oldest
 * rows until the serialised history fits the server's 32 KB note slot. The list
 * is newest-first, so the cap always costs the least interesting run.
 */
const MAX_MOCK = 10;
const MAX_PRACTICE = 20;

/** Slot budget, with headroom under the server's 32 KB hard limit. */
const MAX_BYTES = 28 * 1024;

/** A single question's outcome, enough to rebuild the review. */
export type AttemptResult = {
  /**
   * Question id, e.g. "2.7". Unique **within its section**, not within the
   * paper — every section numbers its own tasks from `1.1`. Anything that maps
   * a result back to content must therefore walk sections in order rather than
   * building one id → question map for the whole paper.
   */
  id: string;
  /** `true`/`false` for a gradeable question, `null` when there is no key. */
  correct: boolean | null;
  /**
   * What the student committed, flattened to a string for display. Truncated:
   * a Writing answer can be a paragraph and is not worth the slot budget.
   */
  given: string;
  /** The key, when there is one. */
  key?: string;
};

export type Attempt = {
  id: string;
  paperId: string;
  scope: "mock" | "practice";
  /** Section id for a practice run, absent for a mock. */
  sectionId?: string;
  /** Human label of what was run, e.g. "Reading (45 min)". */
  label: string;
  startedAt: number;
  finishedAt: number;
  /** Seconds actually spent. For a mock this is the clock's elapsed time. */
  spentSec: number;
  /** Questions with a key, and how many of them were right. */
  graded: number;
  correct: number;
  answered: number;
  total: number;
  /** XP this run paid. Stored so the history can show its value. */
  xp: number;
  results: AttemptResult[];
  /**
   * How the flat `results` list was partitioned when the run was checked, as
   * `[sectionId, gradeableCount]` pairs in paper order.
   *
   * Needed because question ids are only unique within a section, and because a
   * review must keep working after the content gains or loses tasks: replaying
   * the list positionally against *today's* paper would drift the moment an
   * author inserts a question. Four short ids cost almost nothing in the note
   * slot; older rows simply lack the field and fall back to the positional
   * replay.
   */
  layout?: Array<{ id: string; count: number }>;
};

type Persisted = { attempts: Attempt[] };
type Scope = Attempt["scope"];

const MAX_GIVEN = 120;

function readPersisted(): Attempt[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];

    const parsed = JSON.parse(raw) as Partial<Persisted>;

    return Array.isArray(parsed?.attempts) ? sanitize(parsed.attempts) : [];
  } catch {
    return [];
  }
}

function sanitize(value: unknown): Attempt[] {
  if (!Array.isArray(value)) return [];

  return value
    .filter((row): row is Attempt => {
      if (!row || typeof row !== "object") return false;

      const attempt = row as Partial<Attempt>;

      return (
        typeof attempt.id === "string" &&
        typeof attempt.paperId === "string" &&
        (attempt.scope === "mock" || attempt.scope === "practice") &&
        typeof attempt.finishedAt === "number" &&
        Array.isArray(attempt.results)
      );
    })
    .map((row) => ({
      ...row,
      ...(Array.isArray(row.layout)
        ? {
            layout: row.layout
              .filter(
                (entry) =>
                  entry &&
                  typeof entry.id === "string" &&
                  typeof entry.count === "number"
              )
              .map((entry) => ({
                id: entry.id,
                count: Math.max(0, Math.trunc(entry.count)),
              })),
          }
        : {}),
      results: row.results
        .filter((result) => result && typeof result.id === "string")
        .map((result) => ({
          id: result.id,
          correct:
            result.correct === true
              ? true
              : result.correct === false
                ? false
                : null,
          given: String(result.given ?? "").slice(0, MAX_GIVEN),
          ...(result.key ? { key: String(result.key).slice(0, MAX_GIVEN) } : {}),
        })),
    }));
}

/** Newest first, and nothing past each scope's ceiling. */
function cap(attempts: Attempt[]): Attempt[] {
  const sorted = [...attempts].sort((a, b) => b.finishedAt - a.finishedAt);

  const mock = sorted.filter((row) => row.scope === "mock").slice(0, MAX_MOCK);
  const practice = sorted
    .filter((row) => row.scope === "practice")
    .slice(0, MAX_PRACTICE);

  return trimToBudget(
    [...mock, ...practice].sort((a, b) => b.finishedAt - a.finishedAt)
  );
}

/**
 * Drop the oldest rows until the payload fits the note slot.
 *
 * The per-scope ceilings are guesses about an average row; a paper with many
 * long answers can blow past 32 KB well before ten rows exist. Failing at the
 * server after a run the student worked for is not acceptable, so the size is
 * checked here and the oldest history pays for it.
 */
function trimToBudget(attempts: Attempt[]): Attempt[] {
  const rows = [...attempts];

  while (rows.length > 1 && estimateBytes(rows) > MAX_BYTES) {
    rows.pop();
  }

  return rows;
}

function estimateBytes(attempts: Attempt[]) {
  return JSON.stringify({ attempts }).length;
}

let state: Attempt[] = cap(readPersisted());
const listeners = new Set<() => void>();

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify({ attempts: state }));
  } catch {
    // Private mode: history still works for this page view.
  }
}

/* ---------------------------------------------------------------- sync */

let syncTimer: ReturnType<typeof setTimeout> | null = null;
let syncing = false;
let resync = false;

async function syncNow() {
  syncTimer = null;

  if (syncing) {
    resync = true;
    return;
  }

  syncing = true;
  resync = false;

  try {
    await api.putNote(SLOT, { attempts: state });
  } catch {
    syncTimer = setTimeout(syncNow, 5000);
  } finally {
    syncing = false;

    if (resync) scheduleSync();
  }
}

function scheduleSync() {
  if (syncTimer) clearTimeout(syncTimer);

  syncTimer = setTimeout(syncNow, 1200);
}

function emit() {
  persist();
  scheduleSync();
  listeners.forEach((listener) => listener());
}

/**
 * Merge the account's history with the local mirror.
 *
 * Unlike the level counters there is no max to take — attempts are discrete
 * events. The union by `id` is right: a row written on another device is real,
 * and the same row seen twice is one row.
 */
export async function hydrateAttempts() {
  try {
    const stored = await api.getNote(SLOT);

    const remote = sanitize(
      (stored.data as Partial<Persisted> | null)?.attempts ?? []
    );

    if (remote.length === 0) return;

    const byId = new Map<string, Attempt>();

    for (const row of [...state, ...remote]) byId.set(row.id, row);

    const next = cap([...byId.values()]);

    if (next.length === state.length && next.every((row, i) => row.id === state[i].id)) {
      return;
    }

    state = next;
    persist();
    listeners.forEach((listener) => listener());
  } catch {
    // Keep the local snapshot.
  }
}

export function resetAttemptCache() {
  state = [];
  resync = false;

  if (syncTimer) {
    clearTimeout(syncTimer);
    syncTimer = null;
  }

  try {
    localStorage.removeItem(KEY);
  } catch {
    // Storage may be unavailable; nothing to clean up.
  }

  listeners.forEach((listener) => listener());
}

/* ------------------------------------------------------------- writing */

export function recordAttempt(attempt: Attempt) {
  // A re-check of the same run replaces its row rather than duplicating it.
  state = cap([attempt, ...state.filter((row) => row.id !== attempt.id)]);
  emit();
}

export function deleteAttempt(id: string) {
  state = state.filter((row) => row.id !== id);
  emit();
}

/* --------------------------------------------------------------- hooks */

function subscribe(listener: () => void) {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return state;
}

/** Every stored attempt, newest first. */
export function useAllAttempts() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

/**
 * Attempts for one test, split by scope.
 *
 * The mock list and the practice list are returned separately on purpose: the
 * UI shows them as two tables, and a section run is not comparable to a whole
 * paper on the clock.
 */
export function useAttempts(paperId: string | string[], sectionId?: string) {
  const attempts = useAllAttempts();
  const ids = Array.isArray(paperId) ? paperId : [paperId];

  const forPaper = attempts.filter((row) => ids.includes(row.paperId));

  return {
    mock: forPaper.filter((row) => row.scope === "mock"),
    practice: forPaper.filter(
      (row) => row.scope === "practice" && row.sectionId === sectionId
    ),
    all: forPaper,
  };
}

/** Best mock score so far, as a 0…100 percentage, or `null` with no runs. */
export function bestMockPercent(attempts: Attempt[]) {
  let best: number | null = null;

  for (const row of attempts) {
    if (row.scope !== "mock" || row.graded === 0) continue;

    const percent = Math.round((row.correct / row.graded) * 100);

    if (best === null || percent > best) best = percent;
  }

  return best;
}

export type { Scope };
