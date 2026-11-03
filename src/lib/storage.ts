import type { PaperAttempt } from "../types/attempt";
import { api } from "./api";

export interface PaperProgress {
  sectionIndex: number;

  questionIndex: number;

  timeLeft: number;

  bookmarks: string[];

  /**
   * How many questions were answered when the paper was last saved. Answers
   * themselves are not persisted (by design) — this is only a snapshot so the
   * dashboard can show real progress instead of a permanent zero.
   */
  answered?: number;

  /** Denominator that goes with `answered`. */
  total?: number;

  /** Per-section answered counts, index-aligned with `Paper.sections`. */
  sectionAnswered?: number[];
}

/**
 * Progress is owned by the server: the account is the source of truth, so the
 * same position/clock/bookmarks follow you between devices.
 *
 * Reads stay synchronous because the views call them during render; the values
 * come from an in-memory cache that is hydrated once after login. Writes go to
 * the cache immediately and are flushed to the API on a short debounce.
 */
const cache = new Map<string, PaperProgress>();
const dirty = new Set<string>();
let flushTimer: ReturnType<typeof setTimeout> | null = null;
let hydrated = false;

/** Local keys from before accounts existed; migrated once, then removed. */
const LEGACY_PREFIX = "paper-";

/**
 * When each paper was last written locally. A reload can beat the 900 ms
 * debounce, and this lets hydrate pick the newer of the two copies instead of
 * silently rolling back to the server's older row.
 */
const STAMP_KEY = "praxis-progress-stamps";

function readStamps(): Record<string, number> {
  try {
    const raw = localStorage.getItem(STAMP_KEY);
    if (!raw) return {};

    const parsed = JSON.parse(raw) as Record<string, number>;

    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeStamp(paperId: string, at: number) {
  try {
    localStorage.setItem(
      STAMP_KEY,
      JSON.stringify({ ...readStamps(), [paperId]: at })
    );
  } catch {
    // Quota or private mode; the server copy still wins.
  }
}

function legacyKey(paperId: string) {
  return `${LEGACY_PREFIX}${paperId}`;
}

function readLegacy(paperId: string): PaperProgress | null {
  const raw = localStorage.getItem(legacyKey(paperId));
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as unknown;

    // Guard against unrelated `paper-*` keys (e.g. attempt lists) being
    // mistaken for progress.
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return null;
    }

    const value = parsed as PaperProgress;

    return typeof value.sectionIndex === "number" &&
      typeof value.questionIndex === "number"
      ? value
      : null;
  } catch {
    return null;
  }
}

function clearLegacy() {
  const keys: string[] = [];

  for (let index = 0; index < localStorage.length; index += 1) {
    const key = localStorage.key(index);

    if (key && key.startsWith(LEGACY_PREFIX)) keys.push(key);
  }

  for (const key of keys) localStorage.removeItem(key);
}

export function loadProgress(paperId: string): PaperProgress | null {
  const cached = cache.get(paperId);

  if (cached) return cached;

  // Before the first hydrate, fall back to a pre-account value so the first
  // render is not blank.
  if (!hydrated) return readLegacy(paperId);

  return null;
}

async function flush() {
  flushTimer = null;
  firstDirtyAt = 0;

  const ids = [...dirty];
  dirty.clear();

  await Promise.allSettled(
    ids.map(async (id) => {
      const value = cache.get(id);
      if (!value) return;

      try {
        await api.putProgress(id, value);
        writeStamp(id, Date.now());
      } catch {
        // Put it back so the page-hide flush or the next change retries,
        // instead of silently dropping the position.
        if (cache.has(id)) dirty.add(id);
      }
    })
  );

  // Retry failures slowly so an offline tab does not hammer the API.
  if (dirty.size > 0 && flushTimer === null) {
    flushTimer = setTimeout(flush, 30000);
  }
}

/**
 * Debounce that still guarantees an upper bound. The exam clock changes every
 * second, so a plain trailing debounce would never fire while a mock runs —
 * the server would only learn the position when the user finally leaves.
 */
const FLUSH_DELAY = 900;
const FLUSH_MAX_WAIT = 15000;
let firstDirtyAt = 0;

function scheduleFlush() {
  const now = Date.now();

  if (!firstDirtyAt) firstDirtyAt = now;

  if (flushTimer) clearTimeout(flushTimer);

  const wait = Math.max(0, Math.min(FLUSH_DELAY, firstDirtyAt + FLUSH_MAX_WAIT - now));

  flushTimer = setTimeout(flush, wait);
}

export function saveProgress(paperId: string, data: PaperProgress) {
  cache.set(paperId, data);
  dirty.add(paperId);

  // Keep a copy locally so a reload before the debounce fires is not lossy.
  try {
    localStorage.setItem(legacyKey(paperId), JSON.stringify(data));
    writeStamp(paperId, Date.now());
  } catch {
    // Quota or private mode — the server copy still wins.
  }

  scheduleFlush();
}

/** Flush immediately (page hide / sign out). */
export function flushProgress() {
  if (flushTimer) {
    clearTimeout(flushTimer);
    flushTimer = null;
  }

  void flush();
}

/**
 * Pull every stored paper for the signed-in user. Called once after the
 * session is confirmed; also migrates pre-account local values upward.
 */
export async function hydrateProgress() {
  try {
    const { progress } = await api.getProgress();

    cache.clear();
    dirty.clear();

    const stamps = readStamps();

    for (const [paperId, entry] of Object.entries(progress)) {
      if (entry?.data && typeof entry.data === "object") {
        cache.set(paperId, entry.data as PaperProgress);
      }
    }

    // Anything written locally after its server row was saved wins: the write
    // may have been cut off by a reload before the debounce fired.
    for (const [paperId, localAt] of Object.entries(stamps)) {
      const remoteAt = progress[paperId]?.updatedAt ?? 0;

      if (localAt <= remoteAt) continue;

      const value = readLegacy(paperId);

      if (!value) continue;

      cache.set(paperId, value);
      dirty.add(paperId);
    }

    // One-time migration of anything saved before accounts existed.
    const legacy: Array<[string, PaperProgress]> = [];

    for (let index = 0; index < localStorage.length; index += 1) {
      const key = localStorage.key(index);

      if (!key || !key.startsWith(LEGACY_PREFIX)) continue;

      const paperId = key.slice(LEGACY_PREFIX.length);

      if (stamps[paperId]) continue;

      const value = readLegacy(paperId);

      if (value && !cache.has(paperId)) legacy.push([paperId, value]);
    }

    for (const [paperId, value] of legacy) {
      cache.set(paperId, value);

      try {
        await api.putProgress(paperId, value);
        writeStamp(paperId, Date.now());
      } catch {
        // Leave it dirty so the page-hide flush or the next change retries.
        dirty.add(paperId);
      }
    }

    hydrated = true;
  } catch {
    // Offline or an old server: keep whatever is in the local cache.
    hydrated = true;
  }
}

export function resetProgressCache() {
  cache.clear();
  dirty.clear();
  hydrated = false;
  firstDirtyAt = 0;

  if (flushTimer) {
    clearTimeout(flushTimer);
    flushTimer = null;
  }

  // The local mirror belongs to the account that was signed in. Leaving it
  // behind would show the previous user's position to the next person on this
  // device, so drop it — the server is the source of truth.
  clearLegacy();

  try {
    localStorage.removeItem(STAMP_KEY);
  } catch {
    // Storage may be unavailable; nothing to clean up.
  }
}

export function saveAttempt(attempt: PaperAttempt) {
  localStorage.setItem(`attempt-${attempt.id}`, JSON.stringify(attempt));
}

export function loadAttempt(id: string) {
  const raw = localStorage.getItem(`attempt-${id}`);

  return raw ? JSON.parse(raw) : null;
}

export function getPaperAttempts(paperId: string) {
  const ids = JSON.parse(
    localStorage.getItem(`paper-${paperId}-attempts`) ?? "[]"
  );

  return ids.map(loadAttempt).filter(Boolean);
}

export function registerAttempt(paperId: string, id: string) {
  const attempts = JSON.parse(
    localStorage.getItem(`paper-${paperId}-attempts`) ?? "[]"
  );

  attempts.push(id);

  localStorage.setItem(
    `paper-${paperId}-attempts`,
    JSON.stringify(attempts)
  );
}

export { clearLegacy };

// Keep an unsynced write from being lost when the tab closes.
if (typeof window !== "undefined") {
  window.addEventListener("pagehide", flushProgress);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flushProgress();
  });
}
