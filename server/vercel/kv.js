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

    async ping() {
      return;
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
 * Create the table once per instance.
 *
 * Concurrent cold starts can all run this at the same moment, and `IF NOT
 * EXISTS` is not atomic: two of them can pass the catalog check and the loser
 * gets a unique-violation on `pg_class`. That error means "somebody else just
 * made it", which is success, so it is swallowed by code rather than by
 * catching everything.
 */
const DUPLICATE_OBJECT = new Set(["42P07", "42710"]);

async function ensureSchema(pool) {
  try {
    await pool.query(TABLE);
  } catch (error) {
    if (!DUPLICATE_OBJECT.has(error?.code)) throw error;
  }

  try {
    await pool.query(PREFIX_INDEX);
  } catch {
    // No `text_pattern_ops` here: fall back to a plain index so a prefix scan
    // is still an index scan, just a slower one.
    await pool.query(PLAIN_INDEX).catch(() => {});
  }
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
          // `undefined` means "the connection string already says" — adding an
          // `ssl` here would override its `sslmode` rather than default it.
          ...(ssl === undefined ? {} : { ssl }),
          max: 4,
          idleTimeoutMillis: 10_000,
          connectionTimeoutMillis: 10_000,
        });

        /**
         * An idle client that drops (a pooled connection reaped by the provider,
         * a network blip) emits `error` on the pool. With no listener, Node
         * treats that as an uncaught exception and takes the whole Function
         * down — the client is already gone from the pool at that point, so the
         * right response is to log and keep serving.
         */
        instance.on("error", (error) => {
          console.error("[pg pool]", error.message);
        });

        await ensureSchema(instance);

        return instance;
      })();

      /**
       * A rejected promise must not be cached. A transient failure while the
       * schema statement runs would otherwise poison this instance for the rest
       * of its life: every later request would re-await the same rejection, and
       * a warm Function would keep failing after the database came back.
       */
      poolPromise.catch(() => {
        poolPromise = null;
      });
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

    /**
     * Prove the store is reachable, not merely configured.
     *
     * `/api/health` used to report `ok: true` on the strength of a URL being
     * present and the seed loading. It never touched the database, so it stayed
     * green while every real query failed and login 500'd — which sent the
     * investigation after credentials instead of the connection. `SELECT 1`
     * against the actual table is the cheapest thing that distinguishes "a URL
     * is set" from "this deployment can read and write".
     */
    async ping() {
      await (await pool()).query("SELECT 1 FROM kv LIMIT 1");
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
  return resolveDatabaseUrl() !== null;
}

/**
 * Which environment variable supplies the database URL.
 *
 * `DATABASE_URL` is ours. The Vercel Supabase integration instead injects a set
 * of `DATABASE_POSTGRES_*` variables, and a project that has only just been
 * connected in the dashboard has no `DATABASE_URL` at all. Reading the
 * integration's own names means "connect Supabase" is the entire setup step
 * rather than "connect Supabase, then copy one of its variables into ours".
 *
 * Order matters. The pooled URL comes first: a serverless function opens a pool
 * per warm instance, so the direct port is the scarce resource on a small plan
 * and a cold-start burst of instances can exhaust it. `DATABASE_POSTGRES_URL`
 * is the integration's pooled name; `..._NON_POOLING` is the fallback for a
 * provider that offers no pooler at all.
 *
 * Only `postgres://` and `postgresql://` are accepted, so a half-populated
 * integration (or a variable set to a dashboard placeholder) is treated as
 * absent instead of being handed to the driver as a malformed URL.
 */
const URL_SOURCES = [
  "DATABASE_URL",
  "DATABASE_POSTGRES_URL",
  "DATABASE_POSTGRES_PRISMA_URL",
  "DATABASE_POSTGRES_URL_NON_POOLING",
];

export function resolveDatabaseUrl(env = process.env) {
  for (const name of URL_SOURCES) {
    const value = env[name];

    if (value && /^postgres(ql)?:\/\//.test(value)) {
      return { url: value, source: name };
    }
  }

  return null;
}

/**
 * Decide the TLS settings for a connection string.
 *
 * **`pg` does not let the options object win.** `ConnectionParameters` does
 * `Object.assign({}, config, parse(config.connectionString))`, so every key the
 * URL mentions overwrites what the caller passed. An explicit `ssl` option next
 * to a `?sslmode=` in the URL is therefore silently ignored — which is how a
 * deployment can look correctly configured and still fail every query.
 *
 * There is a second trap in `pg` 8.23: `sslmode=require` is treated as an alias
 * for **verify-full** (the libpq-compatible reading arrives in v9). Supabase's
 * pooler serves a chain signed by its own CA, which is not in Node's trust
 * store, so `require` fails with `SELF_SIGNED_CERT_IN_CHAIN`. The same applies
 * to many managed providers. `rejectUnauthorized: false` still encrypts the
 * connection; it only skips validating the chain, which is what libpq's
 * `require` has always meant.
 *
 * The fix is to remove the SSL parameters from the URL entirely and hand `pg` a
 * single `ssl` value it cannot overwrite.
 */
const SSL_PARAMS = ["sslmode", "ssl", "sslrootcert", "sslcert", "sslkey", "uselibpqcompat"];

export function tlsOptionsFor(connectionString) {
  const mode = /[?&]sslmode=([^&]*)/.exec(connectionString)?.[1]?.toLowerCase() ?? null;

  let url;

  try {
    url = new URL(connectionString);
  } catch {
    url = null;
  }

  const local =
    /(?:^|[/@])(?:localhost|127\.0\.0\.1|\[::1\]|::1)(?::|\/|$)/.test(connectionString);

  if (mode === "disable" || local) {
    return { connectionString: stripSslParams(connectionString, url), ssl: false };
  }

  return {
    connectionString: stripSslParams(connectionString, url),
    // `verify-full` is an explicit request to validate the chain, and the caller
    // who wrote it means it. Anything else is encrypted-only.
    ssl: mode === "verify-full" ? {} : { rejectUnauthorized: false },
  };
}

function stripSslParams(connectionString, parsed) {
  if (!parsed) return connectionString;

  for (const param of SSL_PARAMS) parsed.searchParams.delete(param);

  return parsed.toString();
}

/**
 * The store this deployment should use.
 *
 * `PRAXIS_KV=memory` exists for the integration test and for a throwaway local
 * run. Anything else must have a real database URL; `api/index.js` turns a
 * missing one into an explanatory 501 rather than a half-working login.
 */
export function createStore() {
  if (process.env.PRAXIS_KV === "memory") return memorySingleton();

  const found = resolveDatabaseUrl();

  if (!found) {
    throw new Error(
      "No database URL: set DATABASE_URL (or connect Supabase, which sets DATABASE_POSTGRES_URL)"
    );
  }

  return createPostgresStore(tlsOptionsFor(found.url));
}

/**
 * Memory mode is one process-wide map, not one per call.
 *
 * `createStore()` is invoked from several places and a fresh map each time
 * would mean a login written by one call is invisible to the next — the exact
 * "accepts the login, forgets it on the following request" failure the memory
 * store is documented not to have. It also lets the integration test plant a
 * row in the same map the handler reads.
 */
let memory = null;

function memorySingleton() {
  if (!memory) memory = createMemoryStore();

  return memory;
}
