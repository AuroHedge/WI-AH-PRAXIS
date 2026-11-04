import { useSyncExternalStore } from "react";

import { api } from "./api";
import { awardFocusMinutes } from "./levelStore";
import { announceXp } from "./xpAnnounce";
import { notify } from "./notify";
import { FOCUS_NOTIFICATIONS } from "../content/notifications";
import { playFinish, playPause, playStart } from "./timerSound";

/**
 * Focus session store.
 *
 * Lives outside React on purpose: the timer has to keep running while the user
 * navigates away from /focus, and the tab-title hook reads the same state. Persisted to localStorage so a reload does not lose the
 * session, and driven by a wall-clock deadline so a backgrounded tab does not
 * drift.
 */

const KEY = "praxis-focus-v2";

export const FOCUS_PRESETS = [15, 25, 45, 50] as const;

/**
 * Pomodoro rhythm. Only the shape lives here — the store keeps `minutes` as
 * the length of whatever phase is currently on the clock, so the rest of the
 * UI (dashboard, history) needs no knowledge of the cycle.
 */
export const POMODORO = {
  work: 25,
  shortBreak: 5,
  longBreak: 15,
  /** Work rounds before a long break. */
  cycle: 4,
} as const;

export type FocusMode = "plain" | "pomodoro";
export type FocusPhase = "work" | "break";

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
  /** "plain" is a single timer; "pomodoro" alternates work and breaks. */
  mode: FocusMode;
  /** Which half of the Pomodoro cycle is on the clock. */
  phase: FocusPhase;
  /** Completed work rounds in the current cycle (0…cycle-1). */
  round: number;
};

export type FocusStore = FocusSnapshot & {
  start: () => void;
  pause: () => void;
  reset: () => void;
  /** Switch preset. Stops any run in progress. */
  setMinutes: (minutes: number) => void;
  /** Switch between a single timer and the Pomodoro cycle. */
  setMode: (mode: FocusMode) => void;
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
    mode: "plain",
    phase: "work",
    round: 0,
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
    mode: saved.mode === "pomodoro" ? "pomodoro" : "plain",
    phase: saved.phase === "break" ? "break" : "work",
    round:
      typeof saved.round === "number" && saved.round >= 0
        ? saved.round % POMODORO.cycle
        : 0,
  };
}

let state: FocusSnapshot = load();
const listeners = new Set<() => void>();
let ticker: ReturnType<typeof setInterval> | null = null;

/** Re-entrancy guard for `finish()`; see the comment there. */
let finishing = false;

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
    mode: snapshot.mode,
    phase: snapshot.phase,
    round: snapshot.round,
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
      mode: saved.mode === "pomodoro" ? "pomodoro" : "plain",
      phase: saved.phase === "break" ? "break" : "work",
      round:
        typeof saved.round === "number" && saved.round >= 0
          ? saved.round % POMODORO.cycle
          : 0,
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

  // Guard against a double finish. A backgrounded tab is throttled, so its
  // ticker can wake up after the deadline has already been handled (a
  // `visibilitychange` re-tick does the same), and run this a second time.
  // Without the flag that produced two toasts and two finish cues for one
  // session.
  if (finishing) return;
  finishing = true;

  const finishedMinutes = state.minutes;

  try {
    finishNow(finishedMinutes);
  } finally {
    finishing = false;
  }
}

function finishNow(finishedMinutes: number) {
  // Pomodoro: a work round hands over to a break and vice versa; the cycle
  // counter only advances on completed work.
  if (state.mode === "pomodoro") {
    const wasWork = state.phase === "work";
    const round = wasWork
      ? (state.round + 1) % POMODORO.cycle
      : state.round;
    const nextPhase: FocusPhase = wasWork ? "break" : "work";
    const nextMinutes =
      nextPhase === "break"
        ? round === 0
          ? POMODORO.longBreak
          : POMODORO.shortBreak
        : POMODORO.work;

    // The break starts on its own — that is the point of a cycle. Going back
    // to work is a deliberate click, so an away-from-desk user does not burn
    // a work round.
    const autoStart = nextPhase === "break";

    state = {
      ...state,
      minutes: nextMinutes,
      remaining: nextMinutes * 60,
      running: autoStart,
      deadline: autoStart ? Date.now() + nextMinutes * 60 * 1000 : null,
      phase: nextPhase,
      round,
      sessions: wasWork
        ? [{ minutes: finishedMinutes, at: Date.now() }, ...state.sessions].slice(
            0,
            60
          )
        : state.sessions,
    };

    if (autoStart) ensureTicker();

    emit(true);
    playFinish();

    notify(
      wasWork
        ? FOCUS_NOTIFICATIONS.workFinished(
            finishedMinutes,
            nextPhase === "break" && round === 0
          )
        : FOCUS_NOTIFICATIONS.breakFinished
    );

    // A completed work round is study time and pays XP; a break is not.
    if (wasWork) announceXp(awardFocusMinutes(finishedMinutes));

    return;
  }

  state = {
    ...state,
    remaining: 0,
    running: false,
    deadline: null,
    sessions: [{ minutes: finishedMinutes, at: Date.now() }, ...state.sessions].slice(
      0,
      60
    ),
  };

  // The finished session is worth persisting.
  emit(true);

  announceXp(awardFocusMinutes(finishedMinutes));

  playFinish();

  notify(FOCUS_NOTIFICATIONS.sessionFinished(finishedMinutes));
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

      if (state.mode === "pomodoro") {
        setState({
          running: false,
          deadline: null,
          phase: "work",
          minutes: POMODORO.work,
          remaining: POMODORO.work * 60,
        });
        return;
      }

      setState({
        running: false,
        deadline: null,
        remaining: state.minutes * 60,
      });
    },
    setMinutes(minutes: number) {
      const safe = Math.max(1, Math.min(240, Math.round(minutes)));

      stopTicker();
      // A hand-picked duration means the plain timer, not the Pomodoro cycle.
      setState({
        minutes: safe,
        remaining: safe * 60,
        running: false,
        deadline: null,
        mode: "plain",
      });
    },
    setMode(mode: FocusMode) {
      const minutes =
        mode === "pomodoro" ? POMODORO.work : 25;

      stopTicker();
      setState({
        mode,
        phase: "work",
        round: 0,
        minutes,
        remaining: minutes * 60,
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

/**
 * Which round of the Pomodoro cycle is on the clock, 1-based.
 *
 * During work it is the round being worked; during a break it is the round that
 * just finished, so break 1 still reads as round 1. `round` counts *completed*
 * work rounds and wraps to 0 after the last one, which is the long break after
 * round `cycle` — not round zero.
 */
export function pomodoroRound(state: FocusSnapshot) {
  return state.phase === "work"
    ? state.round + 1
    : state.round === 0
    ? POMODORO.cycle
    : state.round;
}
