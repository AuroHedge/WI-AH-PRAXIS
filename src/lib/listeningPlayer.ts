import { useSyncExternalStore } from "react";

/**
 * One shared audio element for the whole paper run.
 *
 * Listening tasks in a section all point at the same recording, and each task
 * is a separate step in `PaperView`. When the audio element lived inside the
 * player card, switching from Task 1 to Task 2 remounted the card, destroyed
 * the element and stopped playback — so the student had to find their place
 * again. The store owns the element instead; the card is only a view that
 * attaches on mount and releases on unmount.
 *
 * A release is deferred by one macrotask: when React swaps one step for the
 * next, the old card's cleanup runs and the new card's attach runs in the same
 * pass, so a release that is immediately reclaimed never touches the audio. If
 * the next step has no audio card at all, the deferred pause lands and the
 * recording stops instead of playing over a reading task.
 *
 * The element is created lazily, so importing this module in a non-browser test
 * never touches `Audio`.
 */

export type ListeningSnapshot = {
  /** Track currently loaded into the shared element. */
  src: string | null;
  playing: boolean;
  current: number;
  duration: number;
  error: boolean;
};

const INITIAL: ListeningSnapshot = {
  src: null,
  playing: false,
  current: 0,
  duration: 0,
  error: false,
};

let audio: HTMLAudioElement | null = null;
let snapshot: ListeningSnapshot = INITIAL;

/** Cards currently claiming the player. */
let holders = 0;
let releaseTimer: ReturnType<typeof setTimeout> | null = null;

const listeners = new Set<() => void>();

function emit(patch: Partial<ListeningSnapshot>) {
  snapshot = { ...snapshot, ...patch };
  listeners.forEach((listener) => listener());
}

function ensureAudio(): HTMLAudioElement | null {
  if (audio) return audio;
  if (typeof Audio === "undefined") return null;

  const element = new Audio();
  element.preload = "metadata";

  element.addEventListener("play", () => emit({ playing: true }));
  element.addEventListener("pause", () => emit({ playing: false }));
  element.addEventListener("ended", () => emit({ playing: false }));
  element.addEventListener("timeupdate", () =>
    emit({ current: element.currentTime })
  );
  element.addEventListener("loadedmetadata", () =>
    emit({
      duration: Number.isFinite(element.duration) ? element.duration : 0,
    })
  );
  element.addEventListener("error", () =>
    emit({ error: true, playing: false })
  );

  audio = element;
  return element;
}

function syncFromAudio(element: HTMLAudioElement) {
  const playing = !element.paused && !element.ended;
  const duration = Number.isFinite(element.duration) ? element.duration : 0;
  const current = element.currentTime;

  if (
    snapshot.playing !== playing ||
    snapshot.current !== current ||
    snapshot.duration !== duration
  ) {
    emit({ playing, current, duration });
  }
}

/** Called by a mounted player card. Safe to call more than once per mount. */
export function attachListeningTrack(src: string) {
  holders += 1;

  if (releaseTimer !== null) {
    clearTimeout(releaseTimer);
    releaseTimer = null;
  }

  const element = ensureAudio();
  if (!element) return;

  if (snapshot.src !== src) {
    element.pause();
    element.src = src;
    element.currentTime = 0;
    element.load();
    emit({ src, playing: false, current: 0, duration: 0, error: false });
    return;
  }

  // Same track as before: keep the position and the playback state, just make
  // sure this card paints the live values.
  syncFromAudio(element);
}

/** Called by a player card on unmount; pauses if no other card reclaimed it. */
export function releaseListeningTrack() {
  holders = Math.max(0, holders - 1);
  if (holders > 0 || releaseTimer !== null) return;

  releaseTimer = setTimeout(() => {
    releaseTimer = null;
    if (holders > 0) return;

    audio?.pause();
  }, 0);
}

export function toggleListening() {
  const element = audio;
  if (!element || !snapshot.src) return;

  if (element.paused) {
    void element.play().catch(() => emit({ error: true, playing: false }));
  } else {
    element.pause();
  }
}

export function restartListening() {
  const element = audio;
  if (!element || !snapshot.src) return;

  element.currentTime = 0;
  emit({ current: 0 });
  void element.play().catch(() => emit({ error: true, playing: false }));
}

export function seekListening(value: number) {
  const element = audio;
  if (!element || !snapshot.src || !Number.isFinite(value)) return;

  const duration = Number.isFinite(element.duration) ? element.duration : 0;
  const next = Math.max(0, duration > 0 ? Math.min(value, duration) : value);

  element.currentTime = next;
  emit({ current: next });
}

/**
 * Stop and rewind the recording. Used when the paper unmounts or a run is
 * checked: the next paper starts from the top instead of inheriting playback.
 */
export function stopListening() {
  if (releaseTimer !== null) {
    clearTimeout(releaseTimer);
    releaseTimer = null;
  }

  if (!audio) return;

  audio.pause();
  audio.currentTime = 0;

  if (snapshot.playing || snapshot.current !== 0) {
    emit({ playing: false, current: 0 });
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return snapshot;
}

export function useListeningPlayer() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
