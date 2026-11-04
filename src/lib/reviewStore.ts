import { useSyncExternalStore } from "react";

/**
 * The checked run, lifted out of `PaperView`.
 *
 * Checking is a one-way door: once the keys are on screen the paper is no
 * longer an exam. Keeping that fact in a module store rather than in component
 * state means the answer surfaces can read it without prop drilling, and the
 * check panel can be rendered from the same source of truth.
 *
 * `attemptId` points at the row in `lib/attemptStore`, which is where the
 * score and the per-question verdicts live. This store holds no copy: two
 * copies of a score is how they drift apart.
 */

export type ReviewState = {
  attemptId: string;
};

let state: ReviewState | null = null;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

export function setReview(next: ReviewState | null) {
  state = next;
  emit();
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

export function useReview() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
