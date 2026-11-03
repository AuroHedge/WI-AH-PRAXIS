/**
 * Quiet mode: while a timed paper is open, nothing outside the test may
 * interrupt it.
 *
 * The focus timer keeps running — it is just not allowed to raise a toast or
 * play a finish cue over an exam. A student who left a Pomodoro running in
 * another tab should not get "перерыв закончился" in the middle of a mock.
 *
 * This is a runtime flag, not a preference: it is set and cleared by the route
 * that needs it, never by the Settings page.
 */

let quiet = false;

/** Enter/leave quiet mode. Returns the previous value, for safe nesting. */
export function setQuiet(next: boolean) {
  const previous = quiet;
  quiet = next;
  return previous;
}

export function isQuiet() {
  return quiet;
}
