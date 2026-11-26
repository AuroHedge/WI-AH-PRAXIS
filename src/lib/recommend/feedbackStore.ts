import { useSyncExternalStore } from "react";

import { api } from "../api";

/**
 * Feedback on recommendations.
 *
 * This is the loop that would train a model, not a survey. It records one
 * verdict per card the student actually saw — "useful" or "not useful" — plus
 * dismissals, keyed by the recommendation id and the moment it was shown. It is
 * deliberately the smallest such log that is still useful:
 *
 *   - **No free text.** A comment box would collect prose we cannot read at
 *     beta scale and would invite students to write answers into a slot that
 *     syncs to the server.
 *   - **Bounded.** The note slot is 32 KB, so this keeps the most recent
 *     `MAX_EVENTS` verdicts and drops the oldest. It is a training buffer, not
 *     an audit log.
 *   - **Not an NPS instrument.** "Was this suggestion useful" is about the
 *     product's advice; "would you recommend us" is about the product. The
 *     latter still needs a real poll and stays `available: false` in metrics.
 *
 * Storage mirrors every other store: a localStorage copy for instant paint and
 * a server note slot so the verdicts follow the account.
 */

const KEY = "praxis-rec-feedback-v1";
const SLOT = "rec-feedback";

/** Enough to see a trend across a term, small enough for the slot. */
const MAX_EVENTS = 400;

export type FeedbackVerdict = "useful" | "not-useful" | "dismissed";

export type FeedbackEvent = {
  /** Recommendation id, e.g. `municipal-2025-9:reading`. */
  id: string;
  kind: string;
  verdict: FeedbackVerdict;
  at: number;
  /**
   * The score the card had when it was shown. Lets an analysis check whether
   * confidence correlated with usefulness — the first question worth asking of
   * any ranker, and answerable without storing anything about the student.
   */
  score: number;
};

type Persisted = { events: FeedbackEvent[] };

const VERDICTS: FeedbackVerdict[] = ["useful", "not-useful", "dismissed"];

function readPersisted(): FeedbackEvent[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];

    const parsed = JSON.parse(raw) as Partial<Persisted>;

    return sanitize(parsed?.events);
  } catch {
    return [];
  }
}

function sanitize(value: unknown): FeedbackEvent[] {
  if (!Array.isArray(value)) return [];

  return value
    .filter((row): row is FeedbackEvent => {
      if (!row || typeof row !== "object") return false;

      const event = row as Partial<FeedbackEvent>;

      return (
        typeof event.id === "string" &&
        typeof event.kind === "string" &&
        typeof event.at === "number" &&
        typeof event.score === "number" &&
        VERDICTS.includes(event.verdict as FeedbackVerdict)
      );
    })
    .slice(-MAX_EVENTS);
}

/**
 * Newest keeps the id, oldest goes. One card can be judged more than once
 * (it may be shown again a month later), so this is an event log, not a set.
 */
function cap(events: FeedbackEvent[]) {
  return [...events].sort((a, b) => a.at - b.at).slice(-MAX_EVENTS);
}

let state: FeedbackEvent[] = cap(readPersisted());
const listeners = new Set<() => void>();

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify({ events: state }));
  } catch {
    // Private mode: the log still works for this page view.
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
    await api.putNote(SLOT, { events: state });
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
 * Merge the account's log with the local mirror by a composite key.
 *
 * Two devices can each add a verdict for the same card; both are real events,
 * and the timestamp plus id plus verdict is unique enough to dedupe while
 * keeping them.
 */
export async function hydrateRecommendationFeedback() {
  try {
    const stored = await api.getNote(SLOT);
    const remote = sanitize((stored.data as Partial<Persisted> | null)?.events ?? []);

    if (remote.length === 0) return;

    const seen = new Set<string>();
    const merged: FeedbackEvent[] = [];

    for (const event of [...state, ...remote]) {
      const key = `${event.id}|${event.verdict}|${event.at}`;

      if (seen.has(key)) continue;

      seen.add(key);
      merged.push(event);
    }

    const next = cap(merged);

    if (
      next.length === state.length &&
      next.every((event, index) => event.at === state[index].at && event.id === state[index].id)
    ) {
      return;
    }

    state = next;
    persist();
    listeners.forEach((listener) => listener());
  } catch {
    // Keep the local snapshot.
  }
}

export function resetRecommendationFeedbackCache() {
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

export function recordFeedback(
  card: { id: string; kind: string; score: number },
  verdict: FeedbackVerdict
) {
  /**
   * The same verdict twice on the same card says nothing new — the log is read
   * as "latest verdict per card" anyway. A *different* verdict is a change of
   * mind and is recorded.
   */
  const previous = [...state].reverse().find((event) => event.id === card.id);

  if (previous?.verdict === verdict) return;

  state = cap([
    ...state,
    { id: card.id, kind: card.kind, verdict, at: Date.now(), score: card.score },
  ]);

  emit();
}

/** Cards hidden for now: id → when the dismissal happened. */
export function dismissals(events: FeedbackEvent[]) {
  const out: Record<string, number> = {};

  for (const event of events) {
    if (event.verdict === "dismissed") out[event.id] = event.at;
  }

  return out;
}

/** Per-kind totals for the admin panel: shown, useful, not useful. */
export function feedbackTotals(events: FeedbackEvent[]) {
  const byKind = new Map<
    string,
    { kind: string; useful: number; notUseful: number; dismissed: number }
  >();

  for (const event of events) {
    const row = byKind.get(event.kind) ?? {
      kind: event.kind,
      useful: 0,
      notUseful: 0,
      dismissed: 0,
    };

    if (event.verdict === "useful") row.useful += 1;
    else if (event.verdict === "not-useful") row.notUseful += 1;
    else row.dismissed += 1;

    byKind.set(event.kind, row);
  }

  return [...byKind.values()].sort((a, b) => a.kind.localeCompare(b.kind));
}

/* --------------------------------------------------------------- hook */

function subscribe(listener: () => void) {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return state;
}

/** Every recorded verdict, oldest first. */
export function useRecommendationFeedback() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
