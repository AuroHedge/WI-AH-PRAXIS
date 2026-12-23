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
 * Expensive scrypt work is gated by concurrency, not just per-username hits.
 *
 * `AUTH_MAX_REQUESTS` is keyed by account identity so one caller cannot lock
 * out a classroom. That also means an attacker can rotate usernames to bypass
 * the key and force one hash per request. Each hash allocates ~32 MiB, so this
 * gate lets at most a handful run at once and rejects overflow with 429 before
 * it can exhaust memory or starve legitimate logins.
 */
export const AUTH_MAX_CONCURRENT_SCRYPT = 4;
export const AUTH_SCRYPT_QUEUE_MAX = 12;

/** Per-account request cap for authenticated API routes. */
export const API_RATE_WINDOW_MS = 5 * 60 * 1000;
export const API_RATE_MAX = 900;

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

    /** Exposed for tests and diagnostics; loopback is intentionally absent. */
    size() {
      return entries.size;
    },
  };
}

/**
 * Bounded concurrency gate for expensive hashing.
 *
 * `run(fn)` resolves with `fn()` once a slot is free, or rejects with an Error
 * whose `code` is `"scrypt-busy"` when both slots and queue are full. FIFO so
 * legitimate logins already waiting are not repeatedly jumped by new floods.
 */
export function createScryptGate(maxConcurrent, maxQueue) {
  let active = 0;
  const queue = [];

  const pump = () => {
    while (active < maxConcurrent && queue.length > 0) {
      const next = queue.shift();

      active += 1;

      Promise.resolve()
        .then(next.fn)
        .then(next.resolve, next.reject)
        .finally(() => {
          active -= 1;
          pump();
        });
    }
  };

  return {
    run(fn) {
      if (active < maxConcurrent) {
        active += 1;

        return Promise.resolve()
          .then(fn)
          .finally(() => {
            active -= 1;
            pump();
          });
      }

      if (queue.length >= maxQueue) {
        const error = new Error("scrypt gate is full");

        error.code = "scrypt-busy";

        return Promise.reject(error);
      }

      return new Promise((resolve, reject) => {
        queue.push({ fn, resolve, reject });
      });
    },

    stats() {
      return { active, queued: queue.length };
    },
  };
}
