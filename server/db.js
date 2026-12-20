import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

import { config } from "./config.js";

fs.mkdirSync(config.dataDir, { recursive: true });

const file = path.join(config.dataDir, "praxis.sqlite");

export const db = new DatabaseSync(file);

// WAL keeps reads from blocking on writes; NORMAL is durable enough for a
// crash-safe session store and much faster than FULL.
db.exec("PRAGMA journal_mode = WAL");
db.exec("PRAGMA synchronous = NORMAL");
db.exec("PRAGMA foreign_keys = ON");
db.exec("PRAGMA busy_timeout = 5000");

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    username      TEXT NOT NULL,
    username_key  TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at    INTEGER NOT NULL,
    last_login_at INTEGER
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token_hash   TEXT PRIMARY KEY,
    user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at   INTEGER NOT NULL,
    last_seen_at INTEGER NOT NULL,
    expires_at   INTEGER NOT NULL,
    absolute_expires_at INTEGER NOT NULL,
    ip           TEXT,
    user_agent   TEXT
  );

  CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

  CREATE TABLE IF NOT EXISTS progress (
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    paper_id   TEXT NOT NULL,
    data       TEXT NOT NULL,
    updated_at INTEGER NOT NULL,
    PRIMARY KEY (user_id, paper_id)
  );

  CREATE TABLE IF NOT EXISTS notes (
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    slot       TEXT NOT NULL,
    data       TEXT NOT NULL,
    updated_at INTEGER NOT NULL,
    PRIMARY KEY (user_id, slot)
  );

  CREATE TABLE IF NOT EXISTS login_attempts (
    bucket     TEXT PRIMARY KEY,
    failures   INTEGER NOT NULL,
    first_at   INTEGER NOT NULL,
    last_at    INTEGER NOT NULL
  );

  /* One row per visit, where a visit is "this browser showed up, and it has not
     shown up in the last 30 minutes".
     visitor_key is a random token the client keeps in localStorage, not an IP:
     the box sits behind a proxy that collapses every caller to one bridge
     address, so an address-based key would merge the whole school into a single
     visitor. The token identifies a browser, not a person, and is never joined
     to a username. user_id is null for an anonymous visitor on the login
     screen, which is exactly the traffic worth counting most. */
  CREATE TABLE IF NOT EXISTS visits (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    at          INTEGER NOT NULL,
    visitor_key TEXT NOT NULL,
    user_id     INTEGER REFERENCES users(id) ON DELETE SET NULL
  );

  CREATE INDEX IF NOT EXISTS idx_visits_at ON visits(at);
  CREATE INDEX IF NOT EXISTS idx_visits_visitor ON visits(visitor_key, at);

  /* Authored polls. The questions live in "data" as JSON: they are read as a
     whole, never queried by field, and the shape is validated on the way in by
     server/polls.js rather than by the schema. */
  CREATE TABLE IF NOT EXISTS polls (
    id         TEXT PRIMARY KEY,
    data       TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    closed_at  INTEGER
  );

  /* One row per account per poll. The answers are JSON for the same reason, and
     the composite key makes the "merge on save" an upsert rather than a
     read-modify-write in application code. */
  CREATE TABLE IF NOT EXISTS poll_answers (
    poll_id    TEXT NOT NULL REFERENCES polls(id) ON DELETE CASCADE,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    data       TEXT NOT NULL,
    updated_at INTEGER NOT NULL,
    PRIMARY KEY (poll_id, user_id)
  );
`);

/**
 * `role` arrived after the first accounts existed, so `CREATE TABLE IF NOT
 * EXISTS` cannot add it. Add the column when it is missing; the default makes
 * every pre-existing account an ordinary student.
 *
 * Nothing in the product reads it any more — the module library is a folder,
 * not a permissions surface — but the column stays so an existing database
 * keeps opening without a migration step.
 */
const userColumns = db.prepare("PRAGMA table_info(users)").all();

if (!userColumns.some((column) => column.name === "role")) {
  db.exec("ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'student'");
}

/** Remove sessions and throttle buckets that can no longer matter. */
export function pruneExpired() {
  const now = Date.now();

  db.prepare("DELETE FROM sessions WHERE expires_at < ?").run(now);
  db.prepare("DELETE FROM login_attempts WHERE last_at < ?").run(
    now - 24 * 60 * 60 * 1000
  );
}
