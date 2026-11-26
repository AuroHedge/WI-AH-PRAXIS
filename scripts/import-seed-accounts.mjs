/**
 * Import missing accounts from the committed seed into the local SQLite.
 *
 *   node scripts/import-seed-accounts.mjs
 *   node scripts/import-seed-accounts.mjs --dry-run
 *
 * Why this exists: the deployed API reads `server/vercel/accounts.seed.json`,
 * while the desktop API reads `server/data/praxis.sqlite`. The seed is the
 * source of truth and the local database is a copy of it that people then use.
 * When the two drift — a roster edited in the seed, or an older export local to
 * this machine — localhost silently shows fewer accounts than the deployment,
 * which is confusing in exactly the wrong way ("where did tester 1-12 go?").
 *
 * The direction matters: this only **adds** accounts missing locally. It never
 * deletes and never overwrites a hash, because the local database holds real
 * progress and sessions, and a local password change should not be undone from
 * a committed file. Seeded rows are inserted as-is, hashes included.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { db } from "../server/db.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const seedPath = path.join(here, "..", "server", "vercel", "accounts.seed.json");
const dryRun = process.argv.includes("--dry-run");

const seed = JSON.parse(fs.readFileSync(seedPath, "utf8"));

if (!Array.isArray(seed)) {
  throw new Error("accounts.seed.json is not an array");
}

const existing = new Set(
  db
    .prepare("SELECT username_key FROM users")
    .all()
    .map((row) => row.username_key)
);

const missing = seed.filter((row) => !existing.has(row.usernameKey));

console.log(`seed rows:      ${seed.length}`);
console.log(`local rows:     ${existing.size}`);
console.log(`missing locally: ${missing.length}`);

if (missing.length === 0) {
  console.log("Nothing to do — local and seed agree on the roster.");
  process.exit(0);
}

if (dryRun) {
  console.log("\nWould add:");
  for (const row of missing) console.log(`  ${row.usernameKey} (${row.role})`);
  process.exit(0);
}

const insert = db.prepare(
  `INSERT INTO users (username, username_key, password_hash, created_at, last_login_at, role)
   VALUES (?, ?, ?, ?, ?, ?)`
);

for (const row of missing) {
  insert.run(
    row.username,
    row.usernameKey,
    row.passwordHash,
    row.createdAt ?? Date.now(),
    row.lastLoginAt ?? null,
    row.role ?? "student"
  );
}

const after = db.prepare("SELECT COUNT(*) AS n FROM users").get().n;

console.log(`\nAdded ${missing.length}:`);
for (const row of missing) console.log(`  ${row.usernameKey} (${row.role})`);
console.log(`\nlocal rows now: ${after}`);
