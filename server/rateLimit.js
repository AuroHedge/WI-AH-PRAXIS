/**
 * Shared rate-limit constants and a small fixed-window counter.
 *
 * The self-hosted server and the Vercel Function both use these values so the
 * two deployments cannot drift apart. Keys are deliberately chosen per account
 * or visitor identity rather than per client address for authentication:
 * classrooms share one bridge/NAT address, and an IP lockout would otherwise
 * let one caller lock out everyone behind it.
 */

export const AUTH_WINDOW_MS = 5 * 60 * 1000;
export const AUTH_MAX_REQUESTS = 40;

export const THROTTLE_WINDOW_MS = 15 * 60 * 1000;
export const THROTTLE_MAX_FAILURES = 8;

/** One successful registration per client address per cooldown window. */
export const REGISTRATION_COOLDOWN_MS = 10 * 60 * 1000;

/** Best-effort visit pings: cap the work one address can trigger per window. */
export const VISIT_RATE_WINDOW_MS = 10 * 60 * 1000;
export const VISIT_RATE_MAX = 120;

/**
 * In-process fixed-window limiter.
 *
 * `hit()` returns 0 when the request is allowed, or the number of seconds until
 * the current window resets when it is not. Callers choose the key; the map is
 * bounded by explicit pruning, not by trusting the caller's key space to stay
 * small forever.
 */
export function createFixedWindowLimiter(windowMs) {
  const entries = new Map();

  const prune = (now = Date.now()) => {
    for (const [key, entry] of entries) {
      if (now - entry.start >= windowMs) entries.delete(key);
    }
  };

  return {
    hit(key, max, now = Date.now()) {
      const entry = entries.get(key);

      if (!entry || now - entry.start >= windowMs) {
        // Opportunistic prune keeps an unpruned instance (the serverless one)
        // from growing without bound when callers use fresh usernames.
        if (entries.size >= 10_000) prune(now);

        entries.set(key, { start: now, count: 1 });
        return 0;
      }

      if (entry.count >= max) {
        return Math.max(1, Math.ceil((entry.start + windowMs - now) / 1000));
      }

      entry.count += 1;
      return 0;
    },

    prune,
  };
}
