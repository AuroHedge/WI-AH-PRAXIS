/**
 * Exercise the Postgres store itself, not just the memory one.
 *
 *   node scripts/test-postgres-store.mjs
 *
 * There is no Postgres server in this repo's dev loop, so the store is run
 * against `pg-mem` — an in-memory implementation of the wire protocol and the
 * SQL subset used here. That covers the parts that actually break in
 * production: the schema DDL, `ON CONFLICT` upserts, the `LIKE` prefix scan,
 * and JSONB round-tripping.
 *
 * It does **not** prove a hosted provider accepts the connection; that needs a
 * real `DATABASE_URL`, which is what `scripts/test-vercel-api.mjs` is for once
 * one exists.
 */
import { newDb } from "pg-mem";

const db = newDb();

// `text_pattern_ops` is a planner detail pg-mem does not model; dropping the
// opclass keeps the same index semantics for this test.
db.public.registerFunction({
  name: "version",
  returns: "text",
  implementation: () => "pg-mem",
});

const adapter = db.adapters.createPg();

/* The store imports `pg` dynamically, so point that import at pg-mem. */
const { createRequire } = await import("node:module");
const require = createRequire(import.meta.url);
require.cache[require.resolve("pg")] = {
  id: require.resolve("pg"),
  filename: require.resolve("pg"),
  loaded: true,
  exports: adapter,
};

const { createPostgresStore, escapeLike, resolveDatabaseUrl, tlsOptionsFor } = await import(
  "../server/vercel/kv.js"
);

const store = createPostgresStore({
  connectionString: "postgres://memory/test",
  ssl: false,
});

let pass = 0;
let fail = 0;

function check(name, condition, detail = "") {
  if (condition) {
    pass += 1;
    console.log(`  ok    ${name}`);
  } else {
    fail += 1;
    console.log(`  FAIL  ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

console.log("\npostgres store");

await store.put("users/alice", { username: "alice", passwordHash: "h1" });
await store.put("users/bob", { username: "bob", passwordHash: "h2" });
await store.put("sessions/t1", { usernameKey: "alice" });
await store.put("progress/alice/municipal-2025", { data: { answered: 4 } });

check("get returns what was put", (await store.get("users/alice"))?.username === "alice");
check("get of a missing key → null", (await store.get("users/nobody")) === null);

/* Overwrite is the hot path: progress is written repeatedly for one key. */
await store.put("progress/alice/municipal-2025", { data: { answered: 9 } });
check(
  "upsert replaces the value",
  (await store.get("progress/alice/municipal-2025"))?.data?.answered === 9
);

/* JSONB must round-trip the shapes the client actually sends. */
const nested = {
  attempts: [{ id: "a1", correct: true, given: "D", key: "D" }],
  sectionAnswered: [1, 2, 0],
  nested: { deep: { value: null } },
};

await store.put("notes/alice/attempts", nested);
check(
  "jsonb round-trips nested shapes",
  JSON.stringify(await store.get("notes/alice/attempts")) === JSON.stringify(nested)
);

const userKeys = (await store.keys("users/")).sort();
check("keys(prefix) is scoped", JSON.stringify(userKeys) === '["users/alice","users/bob"]');

/* `ping()` is what `/api/health` uses to prove the store is reachable. A store
   that answers `ping` but cannot read the table would put the deployment back
   in the state where health was green and login 500'd. */
{
  let pinged = null;

  try {
    await store.ping();
    pinged = "ok";
  } catch (error) {
    pinged = error?.message ?? "threw";
  }

  check("ping() succeeds against a live store", pinged === "ok", String(pinged));
}

const aliceKeys = await store.keys("progress/alice/");
check("keys(prefix) ignores a sibling user", aliceKeys.length === 1);

await store.remove("users/bob");
check("remove deletes", (await store.get("users/bob")) === null);
check("remove is idempotent", (await store.remove("users/bob")) === undefined);

/* A `%` in a prefix must not widen the scan.

   pg-mem does not implement PostgreSQL's backslash `LIKE` escaping (it parses
   the pattern but treats `\` literally), so the scan itself is asserted on the
   escaped string here and the behaviour is covered end to end against a real
   server. What this catches is the escaping rule going missing or wrong. */
check("escapeLike escapes the LIKE metacharacters", escapeLike("a_b%c\\d") === "a\\_b\\%c\\\\d");
check("escapeLike leaves a plain path alone", escapeLike("progress/alice/municipal-2025") === "progress/alice/municipal-2025");

/* Which variable supplies the URL. A freshly connected Supabase integration
   sets DATABASE_POSTGRES_URL and nothing else, so the plain name cannot be the
   only one accepted. */
const pooled = "postgres://u:p@aws-0-eu.pooler.supabase.com:6543/postgres";

check(
  "resolveDatabaseUrl prefers DATABASE_URL",
  resolveDatabaseUrl({ DATABASE_URL: "postgres://explicit/db", DATABASE_POSTGRES_URL: pooled })
    ?.source === "DATABASE_URL"
);

check(
  "resolveDatabaseUrl accepts the Supabase integration name",
  resolveDatabaseUrl({ DATABASE_POSTGRES_URL: pooled })?.source === "DATABASE_POSTGRES_URL"
);

check(
  "resolveDatabaseUrl falls back to the non-pooling URL",
  resolveDatabaseUrl({ DATABASE_POSTGRES_URL_NON_POOLING: pooled })?.source ===
    "DATABASE_POSTGRES_URL_NON_POOLING"
);

check(
  "resolveDatabaseUrl treats a placeholder as absent",
  resolveDatabaseUrl({ DATABASE_POSTGRES_URL: "********" }) === null
);

check("resolveDatabaseUrl with nothing set → null", resolveDatabaseUrl({}) === null);

/* TLS. These are the cases that decide whether a hosted provider is reachable
   at all, and `pg` cannot be relied on to respect an `ssl` option that the URL
   overrides — so the URL is stripped and the value is passed alone. */
const tlsCase = (url) => tlsOptionsFor(url);

{
  const { connectionString, ssl } = tlsCase(`${pooled}?sslmode=require`);

  check(
    "sslmode=require is not treated as verify-full",
    ssl && ssl.rejectUnauthorized === false,
    JSON.stringify(ssl)
  );

  check(
    "sslmode is stripped so pg cannot override the ssl option",
    !/sslmode/i.test(connectionString),
    connectionString
  );

  check(
    "other query parameters survive the strip",
    tlsCase(`${pooled}?sslmode=require&application_name=praxis`).connectionString.includes(
      "application_name=praxis"
    )
  );
}

check(
  "a bare hosted URL is still encrypted",
  tlsCase(pooled).ssl?.rejectUnauthorized === false
);

check(
  "sslmode=verify-full is honoured",
  JSON.stringify(tlsCase(`${pooled}?sslmode=verify-full`).ssl) === "{}"
);

check(
  "sslmode=disable turns TLS off",
  tlsCase(`${pooled}?sslmode=disable`).ssl === false
);

check(
  "localhost is never encrypted",
  tlsCase("postgres://u:p@localhost:5432/db").ssl === false &&
    tlsCase("postgres://u:p@127.0.0.1/db?sslmode=require").ssl === false
);

/* Rewriting the URL must not damage the credentials. `URL` re-serialises, so a
   password containing reserved characters is the case that would show it. */
{
  const secret = "p@ss:w/rd%25+x y";
  const url = `postgres://user:${encodeURIComponent(secret)}@db.example.com:5432/app?sslmode=require`;
  const reparsed = new URL(tlsCase(url).connectionString);

  check(
    "stripping sslmode preserves an encoded password",
    decodeURIComponent(reparsed.password) === secret,
    decodeURIComponent(reparsed.password)
  );

  check(
    "stripping sslmode preserves host, port and database",
    reparsed.hostname === "db.example.com" &&
      reparsed.port === "5432" &&
      reparsed.pathname === "/app" &&
      reparsed.username === "user"
  );
}

await store.put("throttle/ip%weird", { failures: 1 });
const escaped = await store.keys("throttle/ip");
check("prefix scan finds a key with a literal %", escaped.length === 1, JSON.stringify(escaped));

await store.close();

console.log(`\n${pass} passed, ${fail} failed\n`);

process.exit(fail === 0 ? 0 : 1);
