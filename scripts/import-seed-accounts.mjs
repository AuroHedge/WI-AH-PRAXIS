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
 * The direction matters. This only **adds** accounts missing locally, and it
 * syncs the one roster fact that is the seed's to own: the role. It never
 * deletes an account and never overwrites a password hash, because the local
 * database holds real progress and sessions, and a local password change should
 * not be undone from a committed file.
 *
 * The role is different, and it is not a nicety. The seed is where a promotion
 * is decided; a local row that kept `student` after an admin was added would be
 * the local half of the same bug that locked an admin out of the deployed site.
 * Role is authority, not a credential — so it follows the seed.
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

const local = new Map(
  db
    .prepare("SELECT username_key, role FROM users")
    .all()
    .map((row) => [row.username_key, row.role])
);

const missing = seed.filter((row) => !local.has(row.usernameKey));

/** Accounts already local whose role no longer matches the seed. */
const roleDrift = seed.filter(
  (row) =>
    local.has(row.usernameKey) &&
    local.get(row.usernameKey) !== (row.role ?? "student")
);

console.log(`seed rows:       ${seed.length}`);
console.log(`local rows:      ${local.size}`);
console.log(`missing locally: ${missing.length}`);
console.log(`role drift:      ${roleDrift.length}`);

for (const row of roleDrift) {
  console.log(
    `  ${row.usernameKey}: ${local.get(row.usernameKey)} -> ${row.role ?? "student"}`
  );
}

if (missing.length === 0 && roleDrift.length === 0) {
  console.log("\nNothing to do — local and seed agree on the roster.");
  process.exit(0);
}

if (dryRun) {
  if (missing.length > 0) {
    console.log("\nWould add:");
    for (const row of missing) console.log(`  ${row.usernameKey} (${row.role})`);
  }

  if (roleDrift.length > 0) {
    console.log("\nWould sync role:");
    for (const row of roleDrift) {
      console.log(
        `  ${row.usernameKey}: ${local.get(row.usernameKey)} -> ${row.role ?? "student"}`
      );
    }
  }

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

const setRole = db.prepare("UPDATE users SET role = ? WHERE username_key = ?");

for (const row of roleDrift) {
  setRole.run(row.role ?? "student", row.usernameKey);
}

const after = db.prepare("SELECT COUNT(*) AS n FROM users").get().n;

if (missing.length > 0) {
  console.log(`\nAdded ${missing.length}:`);
  for (const row of missing) console.log(`  ${row.usernameKey} (${row.role})`);
}

if (roleDrift.length > 0) {
  console.log(`\nSynced ${roleDrift.length} role(s).`);
}

console.log(`\nlocal rows now: ${after}`);

