/**
 * Export the SQLite accounts into the serverless seed file.
 *
 *   node scripts/export-accounts.mjs
 *
 * Vercel Functions have no writable disk, so the deployed API cannot open
 * `server/data/praxis.sqlite`. It reads `server/vercel/accounts.seed.json`
 * instead, which this script writes from the same database the desktop API
 * uses.
 *
 * Only password **hashes** leave the database — never plaintext, which the
 * server does not store in the first place. Each hash is scrypt (N=32768,
 * r=8, p=1) over a random 16-character password, so publishing the file does
 * not publish a password; it publishes material that is only useful to someone
 * willing to run a memory-hard attack against a random string per account.
 *
 * Re-run this after creating accounts with `scripts/create-accounts.mjs`, then
 * commit the result: the deployment reads it at build time.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { db } from "../server/db.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(here, "..", "server", "vercel", "accounts.seed.json");

const rows = db
  .prepare(
    `SELECT username, username_key, password_hash, role, created_at, last_login_at
       FROM users
      ORDER BY username_key`
  )
  .all();

const accounts = rows.map((row) => ({
  username: row.username,
  usernameKey: row.username_key,
  passwordHash: row.password_hash,
  role: row.role ?? "student",
  createdAt: row.created_at,
  lastLoginAt: row.last_login_at ?? null,
}));

fs.writeFileSync(out, `${JSON.stringify(accounts, null, 2)}\n`, "utf8");

console.log(`Wrote ${accounts.length} accounts to ${path.relative(process.cwd(), out)}`);
console.log("Plaintext passwords are not included — only their scrypt hashes.");
