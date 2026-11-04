# Backend

One Node 22 process, built on `node:http` and `node:sqlite`, with no third-party
packages. It serves the JSON API and, in production, the built SPA.

## Request lifecycle

```
http.createServer
  └─ security headers added on every response
     └─ try routes in order: method + RegExp on the pathname
        └─ handler(req, res, params)
             ├─ assertAuthRequest()   origin + CSRF (state-changing routes)
             ├─ requireUser()         401 unless a valid session cookie
             ├─ readJson(req)         validated JSON body
             └─ sendJson / sendEmpty
        └─ catch → HttpError becomes { error, code } with its status
        └─ no route → static SPA (prod) / 404 JSON (dev)
```

Every handler is async-safe: a rejected promise is caught and turned into a 500
without taking the process down. `pruneExpired()` runs on an interval to drop
expired sessions and stale throttle buckets.

## API reference

All paths are under `/api`. Requests and responses are JSON. Cookies are
same-origin and `HttpOnly`.

### Auth

#### `POST /api/auth/register`

```json
{ "username": "artem_gulov", "password": "……" }
```

- `201` → `{ "user": { "username": "artem_gulov" } }`, sets the session cookie.
- `400` — invalid name or password (message explains the rule).
- `409` — name already taken.
- `429` — throttled.

Username: 3–32 chars, `[a-zA-Z0-9._-]`, unique case-insensitively. Password:
10–200 code points, at least one letter and one digit, not in the common-password
list. The frontend repeats the length and character-class rules from
`src/lib/password.ts` so the form can reject early — `server/validate.js` stays
the authority and the two must be changed together.

Rate limited per IP and per username key (8 failures / 15 min → lockout).

#### `POST /api/auth/login`

Same body and responses as register (`409` becomes `401`). A login for a
nonexistent user performs a scrypt hash against a dummy digest, so timing does
not reveal whether the account exists. Failures are counted against both the IP
bucket and the `user:<lowercased name>` bucket.

#### `POST /api/auth/logout`

`204`. Revokes the current session row and clears the cookie. Idempotent.

#### `GET /api/auth/me`

- `200` → `{ "user": { "username": "…" } }`
- `401` → `{ "error": "Требуется вход", "code": "unauthenticated" }`

#### `POST /api/auth/password`

```json
{ "currentPassword": "…", "nextPassword": "…" }
```

`204`. Verifies the current password, hashes the new one, and revokes **every
other** session for the account. `401` on a wrong current password.

#### `POST /api/auth/delete`

```json
{ "password": "…" }
```

`204`. Requires the password. `DELETE FROM users` cascades to sessions,
progress and notes.

### Public

#### `GET /api/stats`

No authentication. Aggregate counters for the login screen.

```json
{ "users": 12, "answers": 408 }
```

`answers` is the sum of every stored `sectionAnswered` snapshot across all
progress rows — an approximation of "tasks worked through", deliberately
anonymous.

### Progress (authenticated)

Progress is a free-form JSON object owned by `(user, paper_id)`. The server never
interprets it; it is written by `src/lib/storage.ts`.

#### `GET /api/progress`

```json
{
  "progress": {
    "municipal-2024": { "data": { … }, "updatedAt": 1730000000000 }
  }
}
```

#### `PUT /api/progress/:paperId`

```json
{ "data": { "sectionIndex": 0, "questionIndex": 3, "timeLeft": 7800, … } }
```

`204`. `paperId` must match `^[a-z0-9][a-z0-9-]{0,63}$` (practice slots use
`practice-<paperId>-<sectionId>`, which fits). Payload ceiling: **8 KiB** after
serialisation (`413` above that).

#### `DELETE /api/progress/:paperId`

`204`. Removes the row.

### Notes (authenticated)

A tiny key/value slot shared by the client stores. Same shape as progress,
higher ceiling.

#### `GET /api/notes/:slot`

```json
{ "data": { "minutes": 25, "remaining": 1200, "tasks": [] }, "updatedAt": 173… }
```

Missing slot → `{ "data": null, "updatedAt": 0 }` with `200`.

#### `PUT /api/notes/:slot`

```json
{ "data": { … } }
```

`204`. Slot must match the id pattern above. Ceiling: **32 KiB**. Slots in use:

| Slot       | Owner            | Contents |
| ---------- | ---------------- | -------- |
| `focus`    | `focusStore.ts`  | timer mode/phase/round, remaining seconds, checklist |
| `level`    | `levelStore.ts`  | `answered`, `solved[]`, `focusMinutes` |
| `attempts` | `attemptStore.ts`| the checked-run log, trimmed client-side to ≤ 28 KiB so it stays under the ceiling |

### Modules (authenticated; writes are admin-only)

The PDF library behind `/modules`. Reading is open to any signed-in account;
upload, page-count updates and delete require `users.role = 'admin'`.

Bytes live on disk at `DATA_DIR/modules/pdf/<id>.pdf`; SQLite holds only the
catalogue. The two are written together, and a failed row insert removes the
file it just saved.

#### `GET /api/modules`

```json
{ "modules": [ { "id": "e1cf5941…", "title": "Эссе", "note": "",
                 "bytes": 184320, "pages": 12, "createdAt": 173… } ] }
```

Newest first. `pages` is `null` until a reader has opened the file once.

#### `POST /api/modules`

Raw body, `Content-Type: application/pdf`, **not multipart** — no parser needed
server-side. Metadata rides in URI-encoded headers:

| Header            | Required | Meaning |
| ----------------- | -------- | ------- |
| `X-PDF-Filename`  | no       | original name — only its extension is used to pick the on-disk name |
| `X-Module-Title`  | no       | display title; falls back to the filename stem, then `module` |
| `X-Module-Note`   | no       | one-line note under the title |

The stored filename is a random id, never the uploaded name: `safeFilename()`
only sanitises the original for the title fallback. The body is checked for the
`%PDF-` magic before anything is written, and capped at `MAX_PDF_BYTES` (40 MiB
by default, on the declared length and again while streaming). `201` with the
created module.

#### `GET /api/modules/:id/file`

Streams the PDF with `Accept-Ranges` and honours `Range`, so pdf.js can fetch
one page at a time and the browser can resume. `HEAD` is supported for the same
reason. `Content-Type: application/pdf`, `Content-Disposition: inline`.

#### `PUT /api/modules/:id`

`{ "pages": 12 }` — admin only. The reader reports this on first open; the
library uses it for the `12 стр.` label. The write is **first-write-wins**
(`... AND pages IS NULL`), so a later number cannot drift.

#### `DELETE /api/modules/:id`

Admin only. `200`; removes the row and the file. A missing file is not an error
— the row is still deleted.

### Errors

Every failure uses the same envelope:

```json
{ "error": "Человекочитаемое сообщение", "code": "optional_machine_code" }
```

Messages are Russian because they are surfaced directly in the UI. `code` is
only set where the client branches on it (`unauthenticated`).

| Status | Meaning                                                       |
| ------ | ------------------------------------------------------------- |
| 400    | malformed body, bad id/slot, validation failure               |
| 401    | no session, or wrong password                                 |
| 403    | bad `Origin`, or missing `X-Praxis-Request`                   |
| 409    | username taken                                                |
| 413    | body too large                                                |
| 415    | wrong `Content-Type`                                          |
| 429    | throttled (`Retry-After` set)                                 |
| 500    | unexpected — logged, generic message returned                 |

## Database

SQLite file at `DATA_DIR/praxis.sqlite`, WAL mode, `synchronous = NORMAL`,
foreign keys on, `busy_timeout = 5000`.

```sql
users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  username      TEXT NOT NULL,          -- as typed
  username_key  TEXT NOT NULL UNIQUE,   -- lowercased, for uniqueness
  password_hash TEXT NOT NULL,          -- scrypt$N$r$p$salt$key
  created_at    INTEGER NOT NULL,       -- epoch ms
  last_login_at INTEGER,
  role          TEXT NOT NULL DEFAULT 'student'  -- 'student' | 'admin'
)

sessions (
  token_hash          TEXT PRIMARY KEY, -- sha256 of the cookie value
  user_id             INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at          INTEGER NOT NULL,
  last_seen_at        INTEGER NOT NULL,
  expires_at          INTEGER NOT NULL, -- rolling idle deadline
  absolute_expires_at INTEGER NOT NULL, -- hard cap
  ip                  TEXT,
  user_agent          TEXT
)

progress (
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  paper_id   TEXT NOT NULL,
  data       TEXT NOT NULL,             -- JSON, <= 8 KiB
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, paper_id)
)

notes (
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  slot       TEXT NOT NULL,
  data       TEXT NOT NULL,             -- JSON, <= 32 KiB
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, slot)
)

-- Catalogue only: the PDF bytes live on disk under DATA_DIR/modules/pdf.
modules (
  id          TEXT PRIMARY KEY,         -- 20 hex chars
  title       TEXT NOT NULL,
  note        TEXT NOT NULL DEFAULT '',
  filename    TEXT NOT NULL,            -- <id>.pdf on disk
  bytes       INTEGER NOT NULL,
  pages       INTEGER,                  -- NULL until first open
  uploaded_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at  INTEGER NOT NULL,
  updated_at  INTEGER NOT NULL
)

login_attempts (
  bucket   TEXT PRIMARY KEY,            -- "ip:<sha256 prefix>" | "user:<name>"
  failures INTEGER NOT NULL,
  first_at INTEGER NOT NULL,
  last_at  INTEGER NOT NULL
)
```

Schema is created with `CREATE TABLE IF NOT EXISTS` at boot — there is no
migration runner. Changing a table means writing an idempotent `ALTER`/migration
in `server/db.js` guarded by a check on the existing schema. `users.role` is
exactly that: added by an `ALTER TABLE` only when `PRAGMA table_info(users)`
does not already list it, defaulting existing accounts to `student`. The server
promotes everyone in `ADMIN_USERNAMES` at boot; that promotion is one-way.

## Security model

**Passwords.** scrypt with N=32768, r=8, p=1, 64-byte key, 16-byte random salt,
`maxmem` raised to 256 MiB (N=32768 needs 32 MiB, exactly Node's default limit).
Parameters are stored in the hash string, so they can be raised later without
breaking existing logins. Comparison uses `timingSafeEqual`. A tampered row with
absurd parameters is rejected before allocating memory.

**Sessions.** 32 random bytes, base64url, in the `praxis_session` cookie. Only
the SHA-256 is stored, so a database leak does not leak usable tokens. Cookie
flags: `HttpOnly`, `SameSite=Strict`, `Secure` when configured, `Path=/`.
14-day rolling idle window plus a 30-day absolute cap; both are enforced on
lookup, and expired rows are pruned periodically.

**CSRF.** Three layers for state-changing requests:

1. `SameSite=Strict` cookie — not sent cross-site.
2. `Origin` must match `Host` (skipped when absent, which only affects non-browser
   clients that carry no cookie).
3. `X-Praxis-Request: 1` — a custom header a cross-origin HTML form cannot set,
   plus `Content-Type: application/json`, which forces a preflight.

**Brute force.** Two buckets per attempt (`ip:<hash>` and `user:<name>`),
8 failures in 15 minutes → lockout with `Retry-After`. Counters are in SQLite so
they survive restarts and are shared by every process using the file. A coarse
in-memory limiter (40 auth requests / 5 min / IP) additionally stops someone
burning CPU on scrypt.

**Enumeration.** Login answers are identical for "no such user" and "wrong
password", and the dummy-hash timing equaliser removes the timing side channel.
Registration necessarily reveals that a name is taken.

**Headers.** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`,
`Referrer-Policy: strict-origin-when-cross-origin`, `COOP`/`CORP` same-origin,
`Permissions-Policy` denying geolocation/microphone/camera/payment, HSTS in
production, and a CSP restricting scripts to the origin.

**Transport.** The process does not terminate TLS. Put nginx or Caddy in front,
keep `HOST=127.0.0.1`, enable `NODE_ENV=production` and `TRUST_PROXY=1` (only if
the proxy overwrites `X-Forwarded-For`).

## Static serving (production only)

With `NODE_ENV=production` and a built `dist/`, unmatched paths fall through to
the static handler:

- any path without a file extension serves `index.html` (SPA routing);
- paths inside `dist/assets/` get `Cache-Control: immutable` (content-hashed
  filenames);
- everything else gets a weak ETag and `If-None-Match` support;
- traversal is blocked by resolving the path and rejecting anything escaping
  `staticDir` — a plain `startsWith` would also accept a sibling directory like
  `dist-backup`.

In development the API returns JSON `404` for unknown paths and Vite serves the
SPA instead.

## Config

All settings come from `server/config.js`, which reads environment variables
with defaults. See [operations.md](operations.md#environment) for the table.
