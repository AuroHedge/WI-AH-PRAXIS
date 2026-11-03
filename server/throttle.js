import { db } from "./db.js";

/**
 * Fixed-window failure throttle, backed by SQLite so it survives restarts and
 * works across multiple processes sharing the same file.
 *
 * The window doubles as a lockout: once the cap is hit the bucket refuses all
 * attempts until it ages out. Both the IP bucket and the username bucket are
 * checked, so neither one account nor one host can be hammered.
 */
const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES = 8;

function get(bucket) {
  const row = db
    .prepare("SELECT failures, first_at, last_at FROM login_attempts WHERE bucket = ?")
    .get(bucket);

  if (!row) return null;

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
