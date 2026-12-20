import { api } from "./api";

/**
 * Visit pings.
 *
 * The server counts *arrivals*, not page views (see `server/visits.js`), so the
 * client's whole job is to say "a browser is here" once per load and let the
 * server collapse the rest. Two rules make that honest:
 *
 *   - **One ping per load**, not per route. A student clicking through the
 *     reader would otherwise file a visit every click, and the number would
 *     measure navigation rather than audience.
 *   - **A token, not a fingerprint.** `visitorKey` is random and stored locally;
 *     it identifies this browser across reloads and nothing else. It is never
 *     sent with a username and never read by any other feature.
 *
 * The ping is best effort. It is not awaited, and a failure is swallowed: an
 * unreachable API must not produce an error on a page that otherwise works.
 */

const KEY = "praxis-visitor";

/**
 * The stored token, minted on first use.
 *
 * `crypto.randomUUID` is available in every browser this app supports and is
 * already a v4 UUID string, but the length/charset are trimmed to the shape the
 * server validates so a future change here cannot silently start rejecting
 * every visit.
 */
function visitorKey() {
  try {
    const stored = localStorage.getItem(KEY);

    if (stored && /^[A-Za-z0-9_-]{16,64}$/.test(stored)) return stored;

    const minted = crypto.randomUUID().replace(/-/g, "");

    localStorage.setItem(KEY, minted);

    return minted;
  } catch {
    // Storage disabled (strict privacy mode). A key that lives for this page
    // only still counts the arrival; it just cannot dedupe against the last one.
    return crypto.randomUUID().replace(/-/g, "");
  }
}

/**
 * Report this load. Safe to call once from the app root.
 *
 * Returns nothing on purpose: callers should not branch on the outcome, and a
 * rejected promise here would be noise in the console of a working page.
 */
export function recordVisit() {
  void api.visit(visitorKey()).catch(() => {
    // Counting is not worth an error boundary.
  });
}
