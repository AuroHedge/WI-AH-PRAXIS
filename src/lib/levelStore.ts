import { useSyncExternalStore } from "react";

import { api } from "./api";
import { levelProgress, xpFrom } from "./levels";
import type { GradedAnswer } from "./grading";

/**
 * Lifetime level counters.
 *
 * Answers are not persisted — that is deliberate — so the ladder cannot be
 * recomputed from progress snapshots later. What *is* kept is the smallest set
 * of facts the ladder needs, and only those:
 *
 *   - `answered`     how many answers were committed, ever. Unbounded.
 *   - `solved`       which tasks were ever answered correctly. Bounded by the
 *                    content, because mastering a task is a one-time event.
 *   - `focusMinutes` completed focus minutes, work sessions only.
 *
 * Re-practising a paper therefore always moves the ladder (through `answered`
 * and the timer) without paying the accuracy bonus twice for the same task.
 *
 * Storage is the same pair the focus timer uses: a localStorage mirror for an
 * instant paint, plus a server note slot so the level follows the account.
 */

const KEY = "praxis-level-v1";
const SLOT = "level";

/**
 * Hard ceiling on remembered solved keys.
 *
 * The server's note slot is 32 KB (`server/index.js`). Measured against real
 * ids the keys average ~18 bytes plus JSON quoting, so a thousand of them
 * serialises to ~25 KB — the largest round number that fits. Today's platform
 * has 74 tasks, so this is a guard against a future content library, not a
 * live limit. Insertion order is kept, so the ladder reads `solved.length`
 * and nothing is lost until the library actually passes a thousand tasks.
 */
const MAX_SOLVED = 1000;

export type LevelSnapshot = {
  answered: number;
  /** Keys of tasks answered correctly at least once, ever. */
  solved: string[];
  focusMinutes: number;
};

type Persisted = LevelSnapshot & { savedAt: number };

function freshState(): LevelSnapshot {
  return { answered: 0, solved: [], focusMinutes: 0 };
}

function readPersisted(): Partial<LevelSnapshot> | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as Partial<Persisted>;

    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

function sanitize(value: Partial<LevelSnapshot> | null): LevelSnapshot {
  if (!value) return freshState();

  const solved = Array.isArray(value.solved)
    ? value.solved.filter((key): key is string => typeof key === "string")
    : [];

  return {
    answered:
      typeof value.answered === "number" && value.answered > 0
        ? Math.floor(value.answered)
        : 0,
    solved: solved.slice(-MAX_SOLVED),
    focusMinutes:
      typeof value.focusMinutes === "number" && value.focusMinutes > 0
        ? Math.floor(value.focusMinutes)
        : 0,
  };
}

let state: LevelSnapshot = sanitize(readPersisted());
const listeners = new Set<() => void>();

/**
 * Keys already counted during this page view.
 *
 * In memory on purpose: a reload is a new practice run, so answering the same
 * task again legitimately counts again. Within a run it does not, which is what
 * stops a student from farming the bar by toggling one option back and forth.
 */
let countedThisRun = new Set<string>();

function persist() {
  try {
    localStorage.setItem(
      KEY,
      JSON.stringify({ ...state, savedAt: Date.now() })
    );
  } catch {
    // Private mode: the counters still work for this page view.
  }
}

function localSavedAt() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return 0;

    const parsed = JSON.parse(raw) as { savedAt?: unknown };

    return typeof parsed.savedAt === "number" ? parsed.savedAt : 0;
  } catch {
    return 0;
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
    await api.putNote(SLOT, state);
  } catch {
    // Offline: retry on the next change rather than hammering the endpoint.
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

/**
 * Counters only ever go up, so merging is a max rather than a "newest wins".
 * Two devices used on the same day would otherwise drop one side's work.
 */
function merge(local: LevelSnapshot, remote: LevelSnapshot): LevelSnapshot {
  const solved = Array.from(new Set([...local.solved, ...remote.solved]));

  return {
    answered: Math.max(local.answered, remote.answered),
    solved: solved.slice(-MAX_SOLVED),
    focusMinutes: Math.max(local.focusMinutes, remote.focusMinutes),
  };
}

/** Pull the account's counters once after login. */
export async function hydrateLevels() {
  try {
    const stored = await api.getNote(SLOT);

    if (!stored.data || typeof stored.data !== "object") return;

    const remote = sanitize(stored.data as Partial<LevelSnapshot>);

    // A local edit made while offline is honoured by the merge either way; the
    // timestamp only decides whether to bother re-painting.
    const next = merge(state, remote);
    const changed =
      next.answered !== state.answered ||
      next.focusMinutes !== state.focusMinutes ||
      next.solved.length !== state.solved.length;

    state = next;
    persist();

    if (changed || localSavedAt() < (stored.updatedAt ?? 0)) {
      listeners.forEach((listener) => listener());
    }
  } catch {
    // Keep the local snapshot.
  }
}

export function resetLevelCache() {
  state = freshState();
  countedThisRun = new Set();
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

function emit() {
  persist();
  scheduleSync();

  // While a timed paper is open the counters still advance, but the badge stays
  // still: a bar that jumps on a right answer is an answer key. See
  // `pauseLevelDisplay`.
  if (publishPaused) return;

  listeners.forEach((listener) => listener());
}

/* ------------------------------------------------------------- awarding */

/**
 * Start a fresh run.
 *
 * Called when a paper is opened: answers live in memory and are gone on
 * reload, so reopening a paper is a new run and re-answering the same tasks
 * counts again. Within one run, toggling an option back and forth does not.
 */
export function resetRunCounters() {
  countedThisRun = new Set();
}

/**
 * Record committed answers.
 *
 * Monotone within a run: a task that was answered wrong and then fixed pays
 * accuracy once, and flipping it back to wrong takes nothing away. The
 * correctness bonus is lifetime-once per task, which is why `solved` is a set.
 */
export function awardAnswers(graded: GradedAnswer[]) {
  if (graded.length === 0) return;

  let answered = state.answered;
  const solved = new Set(state.solved);

  graded.forEach(({ key, correct }) => {
    if (!countedThisRun.has(key)) {
      countedThisRun.add(key);
      answered += 1;
    }

    if (correct) solved.add(key);
  });

  const nextSolved =
    solved.size === state.solved.length
      ? state.solved
      : // Newest last: when the ceiling is hit, the oldest masteries are the
        // ones that fall off, and the count only shrinks then — which is why
        // the ceiling is sized far above today's content.
        Array.from(solved).slice(-MAX_SOLVED);

  if (answered === state.answered && nextSolved === state.solved) return;

  state = { ...state, answered, solved: nextSolved };
  emit();
}

/** Credit completed work-session minutes. Breaks are not study time. */
export function awardFocusMinutes(minutes: number) {
  const safe = Math.max(0, Math.floor(minutes));
  if (safe === 0) return;

  state = { ...state, focusMinutes: state.focusMinutes + safe };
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

export function useLevels() {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  return {
    ...snapshot,
    progress: levelProgress(
      xpFrom({
        answered: snapshot.answered,
        correct: snapshot.solved.length,
        focusMinutes: snapshot.focusMinutes,
      })
    ),
  };
}

/* ------------------------------------------------- frozen display */

/**
 * Keep the badge still while a timed paper is open.
 *
 * Both surfaces are visible during an exam, and a bar that jumps further on a
 * right answer than a wrong one is an answer key: watch the bar, learn the
 * verdict. Counters are still recorded and persisted — they are simply not
 * published to the UI until the paper closes.
 */
let publishPaused = false;

export function pauseLevelDisplay() {
  publishPaused = true;
}

export function resumeLevelDisplay() {
  if (!publishPaused) return;

  publishPaused = false;
  listeners.forEach((listener) => listener());
}
