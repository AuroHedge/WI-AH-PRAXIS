import { db } from "./db.js";
import {
  REGISTRATION_COOLDOWN_MS,
  THROTTLE_MAX_FAILURES,
  THROTTLE_WINDOW_MS,
} from "./rateLimit.js";

/**
 * Fixed-window failure throttle, backed by SQLite so it survives restarts and
 * works across multiple processes sharing the same file.
 *
 * The window doubles as a lockout: once the cap is hit the bucket refuses all
 * attempts until it ages out. Auth buckets are keyed by account, never by the
 * shared bridge/proxy address (see the callers), so one attacker behind a
 * classroom NAT cannot lock every account out.
 */
const WINDOW_MS = THROTTLE_WINDOW_MS;
const MAX_FAILURES = THROTTLE_MAX_FAILURES;

/** True when a registration cooldown row is still active; returns retry seconds. */
export function registrationRetryAfter(bucket) {
  const row = db
    .prepare("SELECT last_at FROM login_attempts WHERE bucket = ?")
    .get(bucket);

  if (!row) return 0;

  const wait = row.last_at + REGISTRATION_COOLDOWN_MS - Date.now();

  return wait > 0 ? Math.max(1, Math.ceil(wait / 1000)) : 0;
}

/**
 * Claim the one-registration-per-address slot synchronously. Subsequent
 * concurrent requests from the same address get the wait time instead of
 * racing past the check while the first password hash is being computed.
 */
export function claimRegistration(bucket) {
  const retry = registrationRetryAfter(bucket);

  if (retry > 0) return retry;

  const now = Date.now();

  db.prepare(`
    INSERT INTO login_attempts (bucket, failures, first_at, last_at)
    VALUES (?, 1, ?, ?)
    ON CONFLICT(bucket) DO UPDATE SET
      failures = 1,
      first_at = excluded.first_at,
      last_at = excluded.last_at
  `).run(bucket, now, now);

  return 0;
}

/** Release a claim when registration failed before creating an account. */
export function releaseRegistration(bucket) {
  clearFailures(bucket);
}

const REGISTRATION_BUCKET_PREFIX = "register:";

function get(bucket) {
  const row = db
    .prepare("SELECT failures, first_at, last_at FROM login_attempts WHERE bucket = ?")
    .get(bucket);

  if (!row) return null;

  // Registration cooldown rows share the table with auth failure counters but
  // are not counted attempts; their lifetime is REGISTRATION_COOLDOWN_MS, not
  // the login failure window.
  if (bucket.startsWith(REGISTRATION_BUCKET_PREFIX)) {
    if (row.last_at < Date.now() - REGISTRATION_COOLDOWN_MS) {
      db.prepare("DELETE FROM login_attempts WHERE bucket = ?").run(bucket);
      return null;
    }

    return row;
  }

  if (row.last_at < Date.now() - WINDOW_MS) {
    db.prepare("DELETE FROM login_attempts WHERE bucket = ?").run(bucket);
    return null;
  }

  return row;
}

export function isThrottled(...buckets) {
  return buckets.some((bucket) => {
    const row = get(bucket);

    return Boolean(row && row.failures >= MAX_FAILURES);
  });
}

export function recordFailure(...buckets) {
  const now = Date.now();

  const upsert = db.prepare(`
    INSERT INTO login_attempts (bucket, failures, first_at, last_at)
    VALUES (?, 1, ?, ?)
    ON CONFLICT(bucket) DO UPDATE SET
      failures = CASE
        WHEN login_attempts.last_at < ? THEN 1
        ELSE login_attempts.failures + 1
      END,
      first_at = CASE
        WHEN login_attempts.last_at < ? THEN excluded.first_at
        ELSE login_attempts.first_at
      END,
      last_at = excluded.last_at
  `);

  for (const bucket of buckets) {
    upsert.run(bucket, now, now, now - WINDOW_MS, now - WINDOW_MS);
  }
}

export function clearFailures(...buckets) {
  const statement = db.prepare("DELETE FROM login_attempts WHERE bucket = ?");

  for (const bucket of buckets) statement.run(bucket);
}

/** Seconds until the throttle lifts, for a Retry-After header. */
export function retryAfterSeconds(bucket) {
  const row = get(bucket);

  if (!row) return 0;

  return Math.max(1, Math.ceil((row.last_at + WINDOW_MS - Date.now()) / 1000));
}

/** Longest wait across several buckets, for a single Retry-After header. */
export function retryAfterFor(buckets) {
  return buckets.reduce(
    (max, bucket) => Math.max(max, retryAfterSeconds(bucket)),
    0
  );
}
