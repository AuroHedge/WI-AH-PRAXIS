/**
 * Create beta-tester and staff accounts with generated passwords.
 *
 *   node scripts/create-accounts.mjs
 *   node scripts/create-accounts.mjs --role admin alice bob
 *   node scripts/create-accounts.mjs --count 5 --prefix bp-tester-
 *   node scripts/create-accounts.mjs --count 29 --prefix bp-tester- --reset
 *
 * Passwords are generated here (never stored in the repo), hashed with the same
 * scrypt settings the API uses, and printed once to stdout so they can be handed
 * out. Running the script again is safe: names that already exist are reported
 * and left untouched, so a second run cannot silently reset a tester's password.
 * `--reset` is the deliberate exception: it mints a fresh password for names
 * that already exist, which is what you need when the plaintext from the first
 * run has been lost.
 *
 * The database is the one the server would open — `DATA_DIR` is honoured, so
 * point it at the mounted volume when seeding a deployed host:
 *
 *   DATA_DIR=/srv/praxis/data node scripts/create-accounts.mjs
 */
import { randomInt } from "node:crypto";

import { hashPassword } from "../server/crypto.js";
import { db } from "../server/db.js";

/**
 * No 0/O/1/l/I: passwords get read aloud and retyped from a message, and those
 * five characters are where that goes wrong.
 */
const CHARSET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";

const LENGTH = 16;

/** At least one digit and one letter, both required by `validatePassword`. */
function generatePassword() {
  for (;;) {
    let out = "";

    for (let index = 0; index < LENGTH; index += 1) {
      out += CHARSET[randomInt(CHARSET.length)];
    }

    if (/[a-z]/i.test(out) && /\d/.test(out)) return out;
  }
}

function argValue(flag, fallback) {
  const index = process.argv.indexOf(flag);

  return index === -1 ? fallback : process.argv[index + 1];
}

const role = argValue("--role", "student");
const prefix = argValue("--prefix", null);
const count = Number(argValue("--count", "0"));
const reset = process.argv.includes("--reset");

const explicit = process.argv.slice(2).filter(
  (value, index, all) =>
    !value.startsWith("--") &&
    all[index - 1] !== "--role" &&
    all[index - 1] !== "--prefix" &&
    all[index - 1] !== "--count"
);

const names = explicit.length
  ? explicit
  : prefix && count > 0
    ? Array.from({ length: count }, (_, index) => `${prefix}${index + 1}`)
    : [];

if (names.length === 0) {
  console.error(
    "Usage: node scripts/create-accounts.mjs [--role student|admin] [--prefix bp-tester- --count 29] [--reset] [names…]"
  );
  process.exit(2);
}

const insert = db.prepare(
  `INSERT INTO users (username, username_key, password_hash, created_at, last_login_at, role)
   VALUES (?, ?, ?, ?, NULL, ?)`
);

const rotate = db.prepare(
  "UPDATE users SET password_hash = ?, role = ? WHERE username_key = ?"
);

const exists = db.prepare("SELECT 1 FROM users WHERE username_key = ?");

const created = [];
const skipped = [];

for (const username of names) {
  const key = username.toLowerCase();

  if (exists.get(key)) {
    if (!reset) {
      skipped.push(username);
      continue;
    }

    const password = generatePassword();

    rotate.run(await hashPassword(password), role, key);

    created.push({ username, password });

    continue;
  }

  const password = generatePassword();

  insert.run(username, key, await hashPassword(password), Date.now(), role);

  created.push({ username, password });
}

const rule = "─".repeat(46);

console.log(`\n${rule}`);

for (const { username, password } of created) {
  console.log(`${username.padEnd(20)} ${password}`);
}

console.log(rule);
console.log(
  `${created.length} created as "${role}"${skipped.length ? `, ${skipped.length} already existed` : ""}.`
);

if (skipped.length) {
  console.log(`Skipped: ${skipped.join(", ")}`);
}

console.log(
  "\nPasswords are shown once and are not recoverable from the database.\n"
);
