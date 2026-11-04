/**
 * Key/value storage for the Vercel deployment.
 *
 * The ordinary API (`server/`) keeps everything in SQLite on a volume. Vercel
 * Functions have no writable disk, so this module gives the same four verbs —
 * get, put, remove, keys — over a remote store instead. The rest of the API
 * does not know or care which one it is talking to.
 *
 * **Postgres, not object storage.** The obvious choice on Vercel is Blob, but
 * Blob bills *per write*, gives no transactions, and cannot do a conditional
 * update. This API writes progress on a timer: one three-hour mock flushes
 * hundreds of times, which would burn a free plan's monthly allowance from a
 * single sitting and still leave two devices able to clobber each other. A row
 * per key in Postgres costs none of that, and `ON CONFLICT` makes a write
 * atomic. Neon, Supabase, Vercel Postgres and plain `postgres://` all speak the
 * same protocol, so `DATABASE_URL` is the only thing to set.
 */

/* ---------------------------------------------------------------- memory */

/**
 * In-process store for the integration test and a throwaway local run. Never a
 * silent fallback: `createStore()` only picks it when asked by name, because a
 * silent fallback would accept a login and forget it on the next request.
 */
export function createMemoryStore() {
  const map = new Map();

  return {
    name: "memory",

    async get(key) {
      const value = map.get(key);

      return value === undefined ? null : structuredClone(value);
    },

    async put(key, value) {
      map.set(key, structuredClone(value));
    },

    async remove(key) {
      map.delete(key);
    },

    async keys(prefix) {
      return [...map.keys()].filter((key) => key.startsWith(prefix));
    },

    async close() {},
  };
}

/* -------------------------------------------------------------- postgres */

const TABLE = `
  CREATE TABLE IF NOT EXISTS kv (
    key        TEXT PRIMARY KEY,
    value      JSONB NOT NULL,
    updated_at BIGINT NOT NULL
  );
`;

/**
 * Prefix scans (`key LIKE 'users/%'`) need a `text_pattern_ops` index when the
 * database's default collation is not C — which is every managed Postgres.
 *
 * It is created separately and best-effort: a provider that refuses the opclass
 * (or an in-memory test double that cannot parse it) loses an index, not the
 * API. Correctness never depends on this statement; only the speed of listing
 * one account's keys does.
 */
const PREFIX_INDEX = `
  CREATE INDEX IF NOT EXISTS idx_kv_prefix ON kv (key text_pattern_ops);
`;

const PLAIN_INDEX = `
  CREATE INDEX IF NOT EXISTS idx_kv_prefix_default ON kv (key);
`;

/**
 * Escape a literal string for a `LIKE` prefix pattern.
 *
 * Usernames may contain `_`, which `LIKE` reads as "any one character", so a
 * bare `${prefix}%` would let `users/artem_gulov/…` also match
 * `users/artemXgulov/…`. Backslash is PostgreSQL's default escape character, so
 * escaping the three metacharacters is enough — no `ESCAPE` clause needed.
 */
export function escapeLike(value) {
  return value.replace(/[\\%_]/g, "\\$&");
}

/**
 * Postgres-backed store.
 *
 * One table, one row per key. `key` carries the namespace as a prefix
 * (`users/…`, `sessions/…`, `progress/<user>/…`) so a `LIKE 'prefix%'` scan
 * answers `keys()` and the index above keeps that scan cheap.
 *
 * The pool is created lazily and cached on the module: a warm Function instance
 * reuses one connection for every request it serves, and a cold start pays for
 * exactly one.
 */
export function createPostgresStore({ connectionString, ssl }) {
  let poolPromise = null;

  async function pool() {
    if (!poolPromise) {
      poolPromise = (async () => {
        const { default: pg } = await import("pg");

        const instance = new pg.Pool({
          connectionString,
          // Managed providers present a certificate that validates; a local
          // socket or a `sslmode=disable` URL must not be forced into TLS.
          ssl: ssl === undefined ? { rejectUnauthorized: false } : ssl,
          max: 4,
          idleTimeoutMillis: 10_000,
          connectionTimeoutMillis: 10_000,
        });

        await instance.query(TABLE);

        try {
          await instance.query(PREFIX_INDEX);
        } catch {
          // No `text_pattern_ops` here: fall back to a plain index so a prefix
          // scan is still an index scan, just a slower one.
          await instance.query(PLAIN_INDEX).catch(() => {});
        }

        return instance;
      })();
    }

    return poolPromise;
  }

  return {
    name: "postgres",

    async get(key) {
      const { rows } = await (await pool()).query(
        "SELECT value FROM kv WHERE key = $1",
        [key]
      );

      return rows.length ? rows[0].value : null;
    },

    async put(key, value) {
      await (await pool()).query(
        `INSERT INTO kv (key, value, updated_at)
         VALUES ($1, $2::jsonb, $3)
         ON CONFLICT (key) DO UPDATE
           SET value = excluded.value, updated_at = excluded.updated_at`,
        [key, JSON.stringify(value), Date.now()]
      );
    },

    async remove(key) {
      await (await pool()).query("DELETE FROM kv WHERE key = $1", [key]);
    },

    async keys(prefix) {
      const { rows } = await (await pool()).query(
        "SELECT key FROM kv WHERE key LIKE $1",
        [`${escapeLike(prefix)}%`]
      );

      return rows.map((row) => row.key);
    },

    async close() {
      if (!poolPromise) return;

      const instance = await poolPromise;

      await instance.end();
    },
  };
}

/** True when a database URL is configured. */
export function postgresConfigured() {
  return Boolean(process.env.DATABASE_URL);
}

/**
 * The store this deployment should use.
 *
 * `PRAXIS_KV=memory` exists for the integration test and for a throwaway local
 * run. Anything else must have a real `DATABASE_URL`; `api/[...path].js` turns
 * a missing one into an explanatory 501 rather than a half-working login.
 */
export function createStore() {
  if (process.env.PRAXIS_KV === "memory") return createMemoryStore();

  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error("DATABASE_URL is not set");
  }

  // `?sslmode=disable` (typical for a local Postgres) means no TLS; a hosted
  // URL with no explicit mode gets TLS, which is what every provider expects.
  const disable =
    /[?&]sslmode=disable\b/.test(connectionString) ||
    /localhost|127\.0\.0\.1/.test(connectionString);

  return createPostgresStore({
    connectionString,
    ssl: disable ? false : { rejectUnauthorized: false },
  });
}
