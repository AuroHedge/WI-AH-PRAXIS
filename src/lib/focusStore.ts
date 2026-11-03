import { useSyncExternalStore } from "react";

import { api } from "./api";
import { playFinish, playPause, playStart } from "./timerSound";

/**
 * Focus session store.
 *
 * Lives outside React on purpose: the timer has to keep running while the user
 * navigates away from /focus, and the floating dock on every other page reads
 * the same state. Persisted to localStorage so a reload does not lose the
 * session, and driven by a wall-clock deadline so a backgrounded tab does not
 * drift.
 */

const KEY = "praxis-focus-v2";

export const FOCUS_PRESETS = [15, 25, 45, 50] as const;

export type FocusTask = {
  id: string;
  text: string;
  done: boolean;
};

export type FocusSession = {
  minutes: number;
  at: number;
};

export type FocusSnapshot = {
  /** Length of the current session, in minutes. */
  minutes: number;
  /** Seconds left on the clock. */
  remaining: number;
  running: boolean;
  /** Epoch ms the current run ends at; null while paused. */
  deadline: number | null;
  tasks: FocusTask[];
  sessions: FocusSession[];
};

export type FocusStore = FocusSnapshot & {
  start: () => void;
  pause: () => void;
  reset: () => void;
  /** Switch preset. Stops any run in progress. */
  setMinutes: (minutes: number) => void;
  addTask: (text: string) => void;
  toggleTask: (id: string) => void;
  removeTask: (id: string) => void;
};

function freshState(): FocusSnapshot {
  return {
    minutes: 25,
    remaining: 25 * 60,
    running: false,
    deadline: null,
    tasks: [],
    sessions: [],
  };
}

function readPersisted(): Partial<FocusSnapshot> | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as Partial<FocusSnapshot>;

    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

function load(): FocusSnapshot {
  const saved = readPersisted();
  const base = freshState();

  if (!saved) return base;

  const minutes =
    typeof saved.minutes === "number" && saved.minutes > 0
      ? Math.min(saved.minutes, 240)
      : base.minutes;

  const deadline =
    typeof saved.deadline === "number" ? saved.deadline : null;

  const remaining =
    deadline !== null
      ? Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
      : typeof saved.remaining === "number"
      ? Math.max(0, Math.min(saved.remaining, minutes * 60))
      : minutes * 60;

  return {
    minutes,
    remaining,
    running: deadline !== null && remaining > 0,
    deadline: remaining > 0 ? deadline : null,
    tasks: Array.isArray(saved.tasks)
      ? saved.tasks.filter(
          (task): task is FocusTask =>
            Boolean(task) &&
            typeof task.id === "string" &&
            typeof task.text === "string"
        )
      : [],
    sessions: Array.isArray(saved.sessions)
      ? saved.sessions
          .filter(
            (session): session is FocusSession =>
              Boolean(session) &&
              typeof session.minutes === "number" &&
              typeof session.at === "number"
          )
          .slice(0, 60)
      : [],
  };
}

let state: FocusSnapshot = load();
const listeners = new Set<() => void>();
let ticker: ReturnType<typeof setInterval> | null = null;

function persist(sync: boolean) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...state, savedAt: Date.now() }));
  } catch {
    // Storage may be unavailable (private mode, quota); the session still
    // works for this page view.
  }

  // The second-by-second countdown is derived from `deadline`, so there is no
  // point writing it to the server — only real changes are worth a round trip.
  if (sync) scheduleSync();
}

/** When the local cache was last written, used to win over a stale server copy. */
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

/** Server slot for the focus timer + checklist, scoped to the account. */
const SLOT = "focus";
let syncTimer: ReturnType<typeof setTimeout> | null = null;
let syncing = false;
let resync = false;

function payload(snapshot: FocusSnapshot) {
  return {
    minutes: snapshot.minutes,
    remaining: snapshot.remaining,
    running: snapshot.running,
    deadline: snapshot.deadline,
    tasks: snapshot.tasks,
    sessions: snapshot.sessions,
  };
}

async function syncNow() {
  syncTimer = null;

  // A change made while a write is in flight would otherwise be lost, so mark
  // it and write once more when the current request finishes.
  if (syncing) {
    resync = true;
    return;
  }

  syncing = true;
  resync = false;

  try {
    await api.putNote(SLOT, payload(state));
  } catch {
    // Offline: try again later instead of waiting for the next user action.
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

/** Write pending focus changes now (page hide / sign out). */
function flushFocus() {
  if (!syncTimer) return;

  clearTimeout(syncTimer);
  void syncNow();
}

/**
 * Pull the account's stored focus state once after login. A running session
 * is re-based on its original deadline so it survives a reload.
 */
export async function hydrateFocus() {
  try {
    const stored = await api.getNote(SLOT);

    if (!stored.data || typeof stored.data !== "object") return;

    // A local edit made while offline is newer than the server copy, so keep
    // it rather than silently rolling the user back.
    if (localSavedAt() > (stored.updatedAt ?? 0)) return;

    const saved = stored.data as Partial<FocusSnapshot>;
    const minutes =
      typeof saved.minutes === "number" && saved.minutes > 0
        ? Math.min(saved.minutes, 240)
        : 25;

    const deadline =
      typeof saved.deadline === "number" ? saved.deadline : null;

    const remaining =
      deadline !== null
        ? Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
        : typeof saved.remaining === "number"
        ? Math.max(0, Math.min(saved.remaining, minutes * 60))
        : minutes * 60;

    state = {
      minutes,
      remaining,
      running: deadline !== null && remaining > 0,
      deadline: remaining > 0 ? deadline : null,
      tasks: Array.isArray(saved.tasks) ? saved.tasks : [],
      sessions: Array.isArray(saved.sessions) ? saved.sessions.slice(0, 60) : [],
    };

    if (state.running) ensureTicker();
    else stopTicker();

    listeners.forEach((listener) => listener());
  } catch {
    // Keep the local snapshot.
  }
}

export function resetFocusCache() {
  stopTicker();

  state = freshState();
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

function emit(sync = true) {
  persist(sync);
  listeners.forEach((listener) => listener());
}

function setState(patch: Partial<FocusSnapshot>, sync = true) {
  state = { ...state, ...patch };
  emit(sync);
}

function stopTicker() {
  if (ticker === null) return;

  clearInterval(ticker);
  ticker = null;
}

function finish() {
  stopTicker();

  state = {
    ...state,
    remaining: 0,
    running: false,
    deadline: null,
    sessions: [{ minutes: state.minutes, at: Date.now() }, ...state.sessions].slice(
      0,
      60
    ),
  };

  // The finished session is worth persisting.
  emit(true);

  playFinish();

  window.dispatchEvent(
    new CustomEvent("notify", {
      detail: {
        title: `Сессия на ${state.minutes} минут закрыта`,
        description: "Можно сделать короткий перерыв.",
        type: "success",
      },
    })
  );
}

function tick() {
  if (!state.running || state.deadline === null) return;

  const remaining = Math.max(0, Math.ceil((state.deadline - Date.now()) / 1000));

  if (remaining <= 0) {
    finish();
    return;
  }

  if (remaining !== state.remaining) {
    // Local only: `deadline` is the source of truth, so the server does not
    // need a write for every ticked second.
    setState({ remaining }, false);
  }
}

function ensureTicker() {
  if (ticker !== null) return;

  ticker = setInterval(tick, 1000);
}

function subscribe(listener: () => void) {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return state;
}

if (state.running) ensureTicker();

// A backgrounded tab throttles timers; recalculate as soon as it is visible.
if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && state.running) tick();
    if (document.visibilityState === "hidden") flushFocus();
  });
}

if (typeof window !== "undefined") {
  window.addEventListener("pagehide", flushFocus);
}

export function useFocus() {
  useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  return {
    ...state,
    start() {
      // A finished session restarts from the top instead of refusing to start.
      if (state.remaining <= 0) {
        const total = state.minutes * 60;

        setState({
          remaining: total,
          running: true,
          deadline: Date.now() + total * 1000,
        });

        ensureTicker();
        playStart();
        return;
      }

      setState({
        running: true,
        deadline: Date.now() + state.remaining * 1000,
      });

      ensureTicker();
      playStart();
    },
    pause() {
      if (!state.running) return;

      const remaining =
        state.deadline === null
          ? state.remaining
          : Math.max(0, Math.ceil((state.deadline - Date.now()) / 1000));

      stopTicker();
      setState({ running: false, deadline: null, remaining });
      playPause();
    },
    reset() {
      stopTicker();
      setState({
        running: false,
        deadline: null,
        remaining: state.minutes * 60,
      });
    },
    setMinutes(minutes: number) {
      const safe = Math.max(1, Math.min(240, Math.round(minutes)));

      stopTicker();
      setState({
        minutes: safe,
        remaining: safe * 60,
        running: false,
        deadline: null,
      });
    },
    addTask(text: string) {
      const trimmed = text.trim().slice(0, 200);
      if (!trimmed) return;

      setState({
        tasks: [
          ...state.tasks,
          {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            text: trimmed,
            done: false,
          },
        ].slice(0, 40),
      });
    },
    toggleTask(id: string) {
      setState({
        tasks: state.tasks.map((task) =>
          task.id === id ? { ...task, done: !task.done } : task
        ),
      });
    },
    removeTask(id: string) {
      setState({ tasks: state.tasks.filter((task) => task.id !== id) });
    },
  } satisfies FocusStore;
}

/** "1500" → "25:00" */
export function formatClock(total: number) {
  const safe = Math.max(0, Math.floor(total));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;

  return `${minutes.toString().padStart(2, "0")}:${seconds
    .toString()
    .padStart(2, "0")}`;
}

/** 0 → fresh, 1 → full session still on the clock. */
export function clockFraction(state: FocusSnapshot) {
  const total = state.minutes * 60;

  return total === 0 ? 0 : Math.max(0, Math.min(1, state.remaining / total));
}
