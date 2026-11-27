/**
 * Apply and verify the production hardening in `db/security.sql`.
 *
 *   npm run db:secure                  # dry run: report the current state, change nothing
 *   npm run db:secure -- --apply       # enable RLS, revoke the API roles, then verify
 *   npm run db:secure -- --apply --kill-sessions
 *                                      # ...and invalidate every existing session
 *
 * ## Why a script instead of a snippet
 *
 * The dangerous mistake with RLS is enabling it in a way that also locks the
 * application out — `FORCE ROW LEVEL SECURITY`, or enabling it while the app
 * connects as a role that RLS applies to. Either one turns a security fix into
 * an outage, and the symptom (every query fails) points at credentials rather
 * than at the change that caused it.
 *
 * So this script refuses to run blind. It inspects the role it is connected as
 * and the table's ownership *before* changing anything, and it re-reads the
 * result *afterwards* rather than assuming the statements did what they say.
 *
 * ## Why sessions are a separate, deliberate flag
 *
 * Session tokens are stored as a bare SHA-256, not an HMAC (server/crypto.js),
 * so anyone who could read `sessions/<hash>` could insert a row under a hash of
 * their choosing and be logged in as that account. Closing the Data API does not
 * retract a token that has already been copied out of it. Deleting the rows is
 * the only way to be sure none survives — but it logs out every tester, so it is
 * never implied by `--apply`. The count is printed before the delete.
 *
 * ## Why it can be honest about "safe"
 *
 * The app never uses the Supabase Data API; it connects with `pg` as the table
 * owner. RLS does not apply to an owner or a BYPASSRLS role. This script checks
 * exactly that property for the connection it is given, so "safe to enable" is
 * a measured fact about this database, not an assumption from reading the code.
 */
import { readFile } from "node:fs/promises";

import { resolveDatabaseUrl, tlsOptionsFor } from "../server/vercel/kv.js";
import {
  hardenedProblems,
  rlsAppliesToUs,
  sessionCountWarning,
} from "./lib/rls-guard.mjs";

const APPLY = process.argv.includes("--apply");
const KILL_SESSIONS = process.argv.includes("--kill-sessions");

function fail(message) {
  console.error(`\n  FAIL  ${message}\n`);
  process.exit(1);
}

const found = resolveDatabaseUrl();

if (!found) {
  fail(
    "no database URL. Set DATABASE_URL (or DATABASE_POSTGRES_URL) to the production database."
  );
}

console.log(`database: ${found.source}`);

const { default: pg } = await import("pg");

const { connectionString, ssl } = tlsOptionsFor(found.url);

const pool = new pg.Pool({
  connectionString,
  ...(ssl === undefined ? {} : { ssl }),
  max: 1,
  connectionTimeoutMillis: 15_000,
});

pool.on("error", (error) => console.error("[pg pool]", error.message));

/** Read the facts the decision depends on, in one round trip. */
async function inspect() {
  const client = await pool.connect();

  try {
    const { rows } = await client.query(`
      SELECT
        current_user                                AS role,
        current_setting('is_superuser')             AS superuser,
        pg_get_userbyid(c.relowner)                 AS owner,
        c.relrowsecurity                            AS rls_enabled,
        c.relforcerowsecurity                       AS rls_forced,
        (SELECT rolbypassrls FROM pg_roles WHERE rolname = current_user)
                                                    AS bypassrls
      FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relname = 'kv'
    `);
    return rows[0] ?? null;
  } finally {
    client.release();
  }
}

/** Which roles still hold privileges on the table. */
async function grants() {
  const { rows } = await pool.query(
    `SELECT grantee, string_agg(privilege_type, ',' ORDER BY privilege_type) AS privileges
       FROM information_schema.role_table_grants
      WHERE table_schema = 'public' AND table_name = 'kv'
        AND grantee IN ('anon', 'authenticated', 'PUBLIC')
      GROUP BY grantee`
  );

  return rows;
}

function describe(state, heldGrants) {
  if (!state) {
    console.log("  table public.kv: NOT FOUND");
    return;
  }

  console.log(`  connected as:     ${state.role}`);
  console.log(`  table owner:      ${state.owner}`);
  console.log(`  superuser:        ${state.superuser}`);
  console.log(`  bypassrls:        ${state.bypassrls === true}`);
  console.log(`  RLS enabled:      ${state.rls_enabled}`);
  console.log(`  RLS forced:       ${state.rls_forced}`);
  console.log(
    `  API grants:       ${
      heldGrants.length === 0
        ? "none"
        : heldGrants
            .map((row) => `${row.grantee}(${row.privileges})`)
            .join(", ")
    }`
  );
}

/**
 * A connection failure must read as a diagnosis, not a stack trace.
 *
 * This script is run during an incident, when the person running it is least
 * able to read a driver dump. The codes below are the ones that actually occur
 * against Supabase, and each has a different fix.
 */
function explainConnectionError(error) {
  const code = error?.code;

  if (code === "ECONNREFUSED") {
    return "nothing is listening at that host and port — check the host and port in the URL.";
  }

  if (code === "ENOTFOUND" || code === "EAI_AGAIN") {
    return "that hostname does not resolve — check for a typo in the URL.";
  }

  if (code === "28P01") {
    return "the password in the URL is wrong. Use the database password from Supabase Settings -> Database, not the anon key.";
  }

  if (code === "3D000") {
    return "the database named in the URL does not exist.";
  }

  if (code === "ETIMEDOUT" || code === "ECONNRESET") {
    return "the connection timed out or was reset — a network or provider-side block.";
  }

  return error?.message ?? String(error);
}

try {
  let before;

  try {
    before = await inspect();
  } catch (error) {
    fail(`could not connect: ${explainConnectionError(error)}`);
  }

  if (!before) {
    fail(
      "table public.kv does not exist in this database. Point the URL at the deployment's database."
    );
  }

  console.log("\nbefore");
  describe(before, await grants());

  if (before.rls_forced) {
    // Someone already used FORCE. Enabling is not the thing to undo, but the
    // app may be one request away from a lockout, so say so rather than
    // quietly "succeeding".
    console.log(
      "\n  NOTE  RLS is FORCED. If the app connects as the owner it will be denied."
    );
  }

  if (rlsAppliesToUs(before)) {
    fail(
      "RLS would apply to this connection, so enabling it would break the app. " +
        "Connect as the table owner (or a BYPASSRLS role) — usually the password " +
        "from Supabase Settings -> Database, not the anon key or a restricted role."
    );
  }

  console.log("\n  safe: RLS does not apply to this role, so the app is unaffected.");

  if (!APPLY) {
    console.log("\nDry run. Re-run with --apply to enable RLS and revoke API grants.");
    await pool.end();
    process.exit(0);
  }

  const sql = await readFile(
    new URL("./security.sql", import.meta.url),
    "utf8"
  );

  await pool.query(sql);

  const after = await inspect();
  const heldGrants = await grants();

  console.log("\nafter");
  describe(after, heldGrants);

  // Prove the app's own path still works after the change, and treat a failure
  // as part of the verdict rather than a separate concern.
  let appQueryError = null;

  try {
    await pool.query("SELECT 1 FROM kv LIMIT 1");
  } catch (error) {
    appQueryError = error.message;
  }

  const problems = hardenedProblems(after, heldGrants, appQueryError);

  if (problems.length > 0) {
    fail(`hardening did not land cleanly — ${problems.join("; ")}`);
  }

  console.log("\n  ok    RLS enabled, no API grants, the app's query still works.");

  if (KILL_SESSIONS) {
    const { rows } = await pool.query(
      "SELECT count(*)::int AS n FROM kv WHERE key LIKE 'sessions/%'"
    );

    const n = rows[0]?.n ?? 0;

    // Deleting is not reversible and logs out every tester, so the number is
    // stated as fact before it happens rather than reported afterwards.
    console.log(`\n  sessions before: ${n}`);

    const accounts = await pool
      .query(
        "SELECT count(*)::int AS n FROM kv WHERE key LIKE 'users/%' OR key LIKE 'logins/%'"
      )
      .then((result) => result.rows[0]?.n ?? 0)
      .catch(() => 0);

    const warning = sessionCountWarning(n, accounts);

    if (warning) console.log(`  WARNING  ${warning}`);

    await pool.query("DELETE FROM kv WHERE key LIKE 'sessions/%'");

    const check = await pool.query(
      "SELECT count(*)::int AS n FROM kv WHERE key LIKE 'sessions/%'"
    );

    console.log(`  sessions after:  ${check.rows[0]?.n ?? 0}`);
    console.log("  Everyone must log in again. That is the point.");
  } else {
    console.log(
      "\n  sessions were NOT invalidated. If the table was exposed, add" +
        "\n  --kill-sessions to this command — read `db/incident-sessions.sql` first."
    );
  }

  console.log(
    "\nStill to do, and not fixable by SQL: rotate the database password."
  );
} finally {
  await pool.end().catch(() => {});
}
