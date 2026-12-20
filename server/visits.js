/**
 * Visit counting: one row per browser arrival, deduped into 30-minute visits.
 *
 * What a "visit" is, and why it is not a page view:
 *
 *   - **A visit, not a hit.** Opening `/papers`, clicking a paper, opening the
 *     reader and coming back is one visit. Without dedupe, a single student
 *     clicking around would read as eight visitors and the number would measure
 *     the app's navigation, not its audience.
 *   - **A browser, not a person.** `visitorKey` is a random token the client
 *     mints and keeps in `localStorage`. It survives reloads, so a returning
 *     student is one key, but it is not a fingerprint: clearing storage or
 *     using a private window makes a new one. That is honest — the number is
 *     "browsers that came back", not "humans", and it is deliberately not joined
 *     to a username.
 *   - **Not an address.** The self-hosted box sits behind a proxy that collapses
 *     every caller to one bridge address, so keying on IP would merge the whole
 *     school into a single visitor. The token sidesteps that entirely.
 *
 * The write is cheap and best-effort: a missed visit loses a row, and a visit
 * must never fail a request or add latency to a page load.
 */

export const VISIT_WINDOW_MS = 30 * 60 * 1000;

/**
 * Only accept a key that looks like one the client minted.
 *
 * The value is untrusted input, so it is bounded and restricted to the alphabet
 * the client actually uses (`randomId` → base64url). Anything else is a probe
 * and is dropped rather than stored.
 */
export function normalizeVisitorKey(value) {
  if (typeof value !== "string") return null;

  const key = value.trim();

  if (key.length < 16 || key.length > 64) return null;
  if (!/^[A-Za-z0-9_-]+$/.test(key)) return null;

  return key;
}

/**
 * Should this arrival be written?
 *
 * Returns false when the same visitor already produced a row inside the window,
 * which is what turns a burst of reloads into one visit. The comparison is on
 * the newest row for that key, so it needs no timer or in-memory state and
 * therefore works identically on one long-lived process and on serverless
 * instances that share nothing.
 */
export function isNewVisit(lastSeenAt, now = Date.now()) {
  if (typeof lastSeenAt !== "number" || !Number.isFinite(lastSeenAt)) return true;

  return now - lastSeenAt >= VISIT_WINDOW_MS;
}
