# Backend

One Node 22 process, built on `node:http` and `node:sqlite`, with no third-party
packages. It serves the JSON API and, in production, the built SPA.

`server/vercel/` is the same API with a different edge: the routes are reused
verbatim, but state lives in Postgres (`DATABASE_URL`) instead of the SQLite
file, because a Vercel Function has no writable disk. That port reuses
`server/config.js`, `crypto.js`, `http.js` and `validate.js`, so the request
lifecycle, CSRF rules and password policy described here apply unchanged. The
only differences are listed in [operations.md](operations.md#running-the-api-inside-vercel).

## Request lifecycle

```
http.createServer
  └─ security headers added on every response
     └─ try routes in order: method + RegExp on the pathname
        └─ handler(req, res, params)
             ├─ assertAuthRequest()   origin + CSRF (state-changing routes)
             ├─ requireRateLimitedUser()  401 unless a valid session cookie,
             │                         then charges the per-account API budget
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
- `429` — throttled, the server's scrypt work queue is full (`code: "busy"`), or
  the client address is still inside the registration cooldown (`Retry-After`
  set).

Username: 3–32 chars, `[a-zA-Z0-9._-]`, unique case-insensitively. Password:
8–200 code points, at least one digit; letters are not required (a long passphrase
of digits and symbols is fine), and the common-password list still rejects obvious
choices. The frontend repeats the length and the digit rule from
`src/lib/password.ts` so the form can reject early — `server/validate.js` stays
the authority and the two must be changed together.

Account creation is capped to **one successful registration per client address
per 10 minutes**. The cooldown is claimed before the password hash, so two
concurrent requests from one address cannot both slip through; a claim is
released if account creation fails. Rate limiting is per username key (40
requests / 5 min) and the failure throttle is per `user:<lowercased name>`
bucket (8 failures / 15 min → lockout).

#### `POST /api/auth/login`

Same body and responses as register (`409` becomes `401`). A login for a
nonexistent user performs a scrypt hash against a dummy digest, so timing does
not reveal whether the account exists. Failures are counted against the
`user:<lowercased name>` bucket, and the coarse request limiter is keyed by that
same account identity rather than the client address. Classrooms reach the
self-hosted box through one bridge/NAT address, so an IP-keyed lockout would
let a single caller deny every account behind it; per-account keys keep the
brute-force defence without the shared-address blast radius.

#### `POST /api/auth/logout`

`204`. Revokes the current session row and clears the cookie. Idempotent.

#### `GET /api/auth/me`

- `200` → `{ "user": { "username": "…", "role": "student" | "admin" } }`
- `401` → `{ "error": "Требуется вход", "code": "unauthenticated" }`

`role` is also returned by login and register. It is advisory on the client: the
only thing that acts on it is which sidebar link renders and whether `/admin`
redirects. Authorization is enforced per route, server-side.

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

`204`. Requires the password.

- **SQLite** — `DELETE FROM users` cascades to sessions, progress and notes.
- **Vercel** — a seeded account has no row to delete, so deleting writes a
  `deleted: true` tombstone into `users/<key>` and then removes each of the
  account's `progress/<key>/<paperId>` rows. `remove()` is an exact-key delete,
  so removing the bare `progress/<key>` prefix would delete nothing and leave
  the rows counting toward `/api/stats`.

### Public

#### `GET /api/stats`

No authentication. Aggregate counters for the login screen.

```json
{ "users": 12, "answers": 408 }
```

`answers` is the sum of every stored `sectionAnswered` snapshot across all
progress rows — an approximation of "tasks worked through", deliberately
anonymous. Both implementations memoise the result for 60 s per instance and
invalidate it on progress writes (the self-hosted server also does so on
account creation and deletion), so anonymous polling cannot re-scan the whole
progress table per request.

#### `POST /api/visits`

No authentication. Records one browser arrival.

`204` when handled — whether a row was written or the arrival was deduped. The
login screen is where most arrivals are, so requiring a session would hide the
traffic most worth counting. Excess requests from one address get `429` with
`Retry-After` (best-effort cap: 120 requests / 10 minutes), bounding the
anonymous write/read work while leaving normal classroom loads well inside the
limit.

Body: `{ visitorKey }`. The key is a random token the client keeps in
`localStorage`, validated by shape (`16–64` chars of `[A-Za-z0-9_-]`) and
ignored if it does not match. An arrival inside 30 minutes of the same key's last
one is not written again, which is what makes a reload one visit rather than
five.

A token rather than an IP is deliberate: the box sits behind a proxy that
collapses every caller to one bridge address, so an address-keyed count would
merge the whole school into a single visitor. See `server/visits.js`.

### Progress (authenticated)

Progress is a free-form JSON object owned by `(user, paper_id)`. The server never
interprets it; it is written by `src/lib/storage.ts`.

#### `GET /api/progress`

```json
{
  "progress": {
    "municipal-2025-10-11": { "data": { … }, "updatedAt": 1730000000000 }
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
| `rec-feedback` | `feedbackStore.ts` | recommendation verdicts (`useful` / `not-useful` / `dismissed`) |

### Polls (authenticated)

Authored surveys. The full reference — question types, targeting, aggregation —
is in [polls.md](polls.md); this is the route list.

| Method   | Path                            | Role    |
| -------- | ------------------------------- | ------- |
| `GET`    | `/api/polls`                    | student |
| `GET`    | `/api/polls/:id`                | student |
| `PUT`    | `/api/polls/:id/answers`        | student |
| `GET`    | `/api/admin/polls`              | admin   |
| `POST`   | `/api/admin/polls`              | admin   |
| `PATCH`  | `/api/admin/polls/:id`          | admin   |
| `GET`    | `/api/admin/polls/:id`          | admin   |
| `DELETE` | `/api/admin/polls/:id`          | admin   |

Validation and aggregation live in `server/polls.js` and
`server/pollResults.js` — pure modules imported by both API implementations, so
the SQLite build and the Vercel deployment cannot disagree about what a valid
answer is or what an aggregate means.

Answers are validated **server-side against the stored poll**, never against the
client's copy: a client could otherwise submit an out-of-range scale value or an
option that was never offered.

### Admin (authenticated, `role: "admin"`)

#### `GET /api/admin/accounts`

`200` → `{ "accounts": AdminAccount[] }`, one row per account, sorted by name.
`403 { "code": "forbidden" }` for a student, `401` when unauthenticated.

```json
{
  "username": "…", "role": "admin" | "student",
  "createdAt": 0, "lastLoginAt": 0,
  "answered": 0, "papersStarted": 0, "lastActiveAt": 0,
  "level": { "answered": 0, "solved": 0, "focusMinutes": 0 }
}
```

`answered` is the sum of the progress snapshots' `sectionAnswered`, **including
practice runs** — those are answers the student actually did. `papersStarted`
counts progress rows that are whole papers and deliberately skips the
`practice-<paperId>-<sectionId>` slots, because one mock plus four drilled
sections is one started variant, not five. `lastActiveAt` is the newest progress
write. The `level` triple is the ladder's own counters, so the dashboard shows the
same level the student sees rather than recomputing it from different numbers.

Every row here is read from the **same store the student writes**: the admin call
walks `progress/<key>/<paperId>`, `notes/<key>/level` and `logins/<key>`, which
are exactly the keys the progress, notes and login routes write. There is no
second reporting database to drift, and no client-side cache involved. The two
caveats are staleness, not accuracy: the list is memoised for 60 s per function
instance, and the page fetches once on mount, so a roster opened before a
student's save will not update itself.

The payload is deliberately **counts, timestamps and ladder counters only**.
Answers live in the browser and the keys ship with them, so "admin can read
answers" would be a real power to lose for no gain; hashes and session tokens are
never in it either. The cap is 500 rows and the whole list is memoised for 60 s —
the same shape as `/api/stats`.

Ordering happens in the browser, not in the query: the page sorts on any column,
and each column opens in its natural direction (names A–Z, numbers largest
first). Username breaks ties so the order is stable between renders. The API
returns the roster unsorted on purpose — one order cannot serve every column.

Two implementations, same contract:

- **SQLite** (`server/index.js`) aggregates with two queries, not per-account ones.
- **Vercel** (`server/vercel/app.js`) reads the seed, overlays `users/<key>`
  rows, then fetches `progress/`, `notes/<key>/level` and `logins/<key>` per
  account.

`logins/<key>` is a sibling row written on every successful login, holding
`{ at }`. It is **not** written into `users/<key>`: an override beats the seed,
so stamping a seeded account's own row would copy its hash into the override and
a later reseed could never rotate that password. The admin list takes the later
of this stamp and the seed's `lastLoginAt`.

#### `GET /api/admin/metrics`

`200` → the product dashboard, computed by **one shared module**,
`server/metrics.js`, for both deployments. `403` for a student, `401`
unauthenticated. Not memoised (unlike the roster): it is read deliberately, and a
stale funnel is worse than a slow one.

```json
{
  "generatedAt": 0,
  "weeks": 4,
  "totals": { "accounts": 34, "runs": 0, "withRun": 0 },
  "funnel": { "accounts": 34, "opened": 0, "checked": 0, "activation": null },
  "northStar": { "value": null, "unit": "checked runs / active account / week",
                 "basis": [] },
  "weekly": [ { "weekStart": 0, "activeAccounts": 0, "runs": 0, "perAccount": 0 } ],
  "retention": [ { "weekStart": 0, "activeAccounts": 0, "returned": 0, "rate": null } ],
  "traffic": {
    "visits": 3,
    "visitors": 3,
    "daily": [ { "date": "2026-12-16", "visits": 3 } ],
    "weekly": [ { "weekStart": 0, "visits": 0, "visitors": 0 } ]
  },
  "materials": {
    "opens": [ { "slot": "municipal-2025-9", "accounts": 1 } ],
    "checks": [ { "paperId": "municipal-2025-9", "scope": "mock",
                  "accounts": 1, "runs": 2 } ]
  },
  "recommendations": {
    "totals": { "events": 3, "accounts": 1, "useful": 1, "notUseful": 1,
                "dismissed": 1, "usefulRate": 0.5 },
    "byKind": [ { "kind": "drill", "useful": 1, "notUseful": 1, "dismissed": 0 } ]
  },
  "deferred": {
    "nps": { "available": false, "reason": "needs-poll" },
    "feedback": { "available": false, "reason": "needs-poll" }
  }
}
```

The definitions, and why each is the one chosen:

| Field | Definition |
| ----- | ---------- |
| unit of work | a **checked run** — a mock or section drill that reached the key. Not a page view, not time. |
| `funnel.opened` | distinct accounts with a saved progress row (`progress/` slot) |
| `funnel.checked` | distinct accounts with at least one row in the `attempts` note slot |
| `funnel.activation` | `checked / accounts`; `null` when there are no accounts |
| `northStar.value` | mean of `weekly[].perAccount` over **completed** weeks. `null` when no completed week had a run — a `0.0` would read as a measured quiet week. |
| `weekly[]` | calendar weeks, Monday 00:00 **UTC**, oldest first; the last is the current, partial week |
| `retention[]` | rolling week-over-week: of the accounts active in week *W*, how many ran in *W+1*. `rate` is `null` when nobody was active, never `0` |
| `materials.opens[]` | `slot` → distinct accounts. Practice slots are `practice-<paperId>-<sectionId>`. |
| `materials.checks[]` | checked runs grouped by paper + scope + section |
| `recommendations.totals` | verdicts from the `rec-feedback` note slot, by kind; `usefulRate` is `useful / (useful + notUseful)`, dismissals excluded, `null` with no votes |
| `traffic.visits` | one per browser arrival, deduped so repeated loads within 30 minutes are one visit; includes anonymous arrivals |
| `traffic.visitors` | distinct `visitorKey` tokens across all visits |
| `traffic.daily[]` | visits per UTC day, newest first, at most 30 days |
| `traffic.weekly[]` | visits and distinct visitors per calendar week, same buckets as `weekly[]` |

Decisions worth keeping:

- **Reach, not hits.** "Views per material" at beta scale is noise (one person
  reloading a paper five times says nothing), so every material figure is a
  count of *distinct accounts*.
- **Outcome events only — with one exception.** Time on page, scroll depth and
  session length are not collected anywhere. The product's orientation is
  productivity over attention, so a metric that would reward keeping a student on
  the page is not measured. `traffic` is the deliberate exception: it counts
  arrivals, not time or hits, because the funnel starts at an account and cannot
  see the people who land on the login screen and never register.
- **Rolling retention, not first-touch cohorts.** The client trims the attempt
  slot (10 mocks, 20 drills), so "their first ever run" can fall off the end.
  Week-over-week only needs recent rows, which are still there.
- **Only known accounts count.** A progress row whose owner is not in the roster
  is dropped, so the funnel's stages can never exceed its own denominator.
- **`runs` is what survives in the slot,** not a lifetime counter. The weekly
  series is the number to read; it is complete for the window while the slot is
  not full.
- **Curated outbound links are not "materials".** They are not our content and
  would need click tracking; see `src/content/resources.ts`.
- **`deferred` is data, not an omission.** NPS and client feedback need a survey
  instrument the product deliberately does not have yet. Returning them as
  `{ available: false }` keeps the slot honest instead of deriving an NPS from
  behaviour, which would be a fabrication. The admin page shows a single
  `TODO: опрос, NPS` line for it.
- **Recommendation feedback is not NPS.** "Was this advice useful" judges one
  card and needs no survey; "would you recommend us" judges the product and does.
  They stay in separate fields so neither is an average of the other. See
  [recommendations.md](recommendations.md).

Collection is five scans: account keys, every `progress/` slot, the
`notes/<key>/attempts` and `notes/<key>/rec-feedback` rows, and the `visits`
table (or its `visits/` prefix on Vercel). `server/index.js` does it with SQL
queries and a user-id map; `server/vercel/app.js` with a `keys("progress/")`
prefix list, one get per row, and the same seed-plus-override roster
`adminAccounts()` uses, so the denominator matches the table above it.

The two deployments store visits differently and pass both shapes to
`buildMetrics`: SQLite keeps one row per arrival (`{ visitorKey, at }`), while
Vercel KV keeps one row per browser with an array of recent timestamps
(`{ visitorKey, stamps }`). A KV prefix scan cannot compute per-week or per-day
counts from a single `at`/`count` pair, so the stamps are kept and both shapes
expand into the same dated points before aggregation.

### Modules (authenticated, read-only)

The PDF library behind `/modules`. Reading is open to any signed-in account.
There is no upload, delete or admin role any more: **the folder is the
catalogue**.

There are two folders, and the difference is where they live, not what they are:

| Folder | Lives | Served by | On Vercel |
| ------ | ----- | --------- | --------- |
| `DATA_DIR/modules/` | the developer's disk, next to SQLite | `/api/modules/:id/file` | never — no volume |
| `public/modules/` | the repository, copied into `dist/` | the CDN, at `/modules/…` | always |

`DATA_DIR/modules/` is walked on each list request (depth ≤ 4). The filename is
the title and the subfolder chain is the tag, so either folder reads the same:

```
DATA_DIR/modules/Essay structure.pdf          -> "Essay structure", no tag
DATA_DIR/modules/Writing/Linking words.pdf    -> "Linking words", tag "Writing"
DATA_DIR/modules/Reading/2024/Passage A.pdf   -> "Passage A", tag "Reading / 2024"
```

No restart is needed for a new file to appear. Underscores in filenames become
spaces and the first letter is capitalised; the rest of the name is left alone,
so «2024», abbreviations and acronyms survive. The rules themselves live in
`server/moduleNames.js`, because the manifest generator below applies exactly the
same ones.

Two naming rules that matter, because the folder *is* the catalogue:

- **The folder carries the grouping, not the filename.** «Гайды/Письмо на МЭ.pdf»
  renders as title «Письмо на МЭ», tag «Гайды». Repeating the group in the title
  would read as «Гайды · Письмо на МЭ — гайд».
- **Do not put the publisher in the title.** The OPRI credit is already in the
  PDF's own footer and in the app chrome; a title suffix like `— OPRI` repeats it
  and has to be stripped again by every reader. Use an em dash only inside a real
  phrase («Письмо на МЭ — разбор 2025»), never as a separator before the org.

The module PDFs under `DATA_DIR/modules/` and, like the SQLite file, are
**not committed** (`server/data` is gitignored). A checkout without them has no
disk library; copy the files into place on the machine that runs the API.

Page counts for the disk folder are cached in `DATA_DIR/modules/.pages.json` — a
cache, not state. Deleting it costs a re-parse and nothing else.

#### The committed catalogue (`public/modules`)

A Vercel Function has no volume, so the disk folder cannot exist there. Library
material a tester should see is committed under `public/modules/` instead:

```
public/modules/Гайды/Письмо на МЭ.pdf
public/modules/manifest.json
```

Vite copies the folder into `dist/`, and every host — Vercel's CDN, the Node
server, Vite in dev — serves it at `/modules/…` as a plain static file. No route,
no session, no volume.

`manifest.json` is generated, never hand-edited:

```bash
npm run modules:manifest      # after adding, removing or replacing a file
```

It records each file's `id`, `title`, `tag`, `bytes` and `pages`. Only the file
itself knows its page count, and the list must not parse every PDF to render, so
the count is read once at build time (with pdf.js, the same engine the reader
uses) and committed. The script fails on an unreadable PDF rather than writing a
null, because a broken entry should be caught on the machine that made it.

The browser fetches the manifest, then the PDF from `/modules/…`. The two
catalogues are merged in `src/views/Modules.tsx`: a committed file and a local
file with the same id are the same document, and **the local one wins**, so a
developer iterating on a copy in `DATA_DIR/modules` is not shadowed by the
build's copy. `ModulePdf.source` (`"static" | "disk"`) records which library a row
came from, and only a `"disk"` row reports its page count back to the server.

On Vercel, `/api/modules` answers `{ "modules": [] }` — the disk library is
genuinely absent, and the page must not treat that as an error. It merges the
empty list with the committed catalogue and renders normally.

#### `GET /api/modules`

```json
{ "modules": [ { "id": "Writing/Linking words.pdf", "title": "Linking words",
                 "tag": "Writing", "bytes": 184320, "pages": 12,
                 "modifiedAt": 173… } ] }
```

The **disk** library only. Sorted by tag, then title. `id` is the path relative
to the library root and is what the file route takes. `pages` is `null` until a
reader has opened the file once.

#### `GET /api/modules/:id/file`

`id` is the relative path (percent-encoded, which `decodeURIComponent` on the
request target undoes). It is normalised and then resolved against the library
root; anything that escapes the root, is absolute, or does not end in `.pdf` is
a `404`. Streams with `Accept-Ranges` and honours `Range`, so pdf.js can fetch
one page at a time. `HEAD` is supported for the same reason. `Content-Type:
application/pdf`, `Content-Disposition: inline`.

#### `PUT /api/modules/:id`

`{ "pages": 12 }` — any signed-in reader. The viewer reports this on first open;
the library uses it for the `12 стр.` label. The write is **first-write-wins**,
so a later number cannot drift, and it only ever affects a hint.

Only the **disk** library accepts this: a committed file in `public/modules`
already has its count in the manifest, and that copy is read-only here.

### Listening audio (static, no API)

Listening audio is **not** an API resource. Recordings ship in
`public/listening/<paper-id>/`, Vite copies `public/` into `dist/`, and every
host serves them as ordinary static files with range support:

```
public/listening/municipal-2025-10-11/listening-1.mp3
```

There is deliberately no `/api/listening` route and no upload path. The
contrast with the disk PDF library is the point: a developer uploads documents
after deploy, so those need a server and a persistent volume; a recording is exam
content that changes only when the paper does, so it belongs in the build next
to the paper that uses it. `listeningFileUrl()` appends `.mp3`.

Being static also means the audio works in exactly the deployment shape that
has no volume — which is the Vercel one the beta runs on. The committed module
catalogue in `public/modules` follows the same rule for the same reason.

### Task papers (static, no API)

The downloadable task papers take the same route, as build artefacts rather than
library files:

```
public/papers/municipal-2025-10-11.pdf
```

`server/index.js` serves the directory from `dist`, and `MIME` now maps `.pdf`
to `application/pdf` so a direct hit opens rather than downloads. A request for
a missing `.pdf` answers 404 instead of the SPA shell — the SPA fallback applies
only to extension-less paths, so a bad download link cannot silently return
HTML. On Vercel the file is a plain CDN asset, outside the `/api` rewrite.

### Errors

Every failure uses the same envelope:

```json
{ "error": "Человекочитаемое сообщение", "code": "optional_machine_code" }
```

Messages are Russian because they are surfaced directly in the UI. `code` is
only set where the client branches on it (`unauthenticated`) or to make a
flood-guard refusal distinguishable (`busy`).

| Status | Meaning                                                       |
| ------ | ------------------------------------------------------------- |
| 400    | malformed body, bad id/slot, validation failure               |
| 401    | no session, or wrong password                                 |
| 403    | bad `Origin`, or missing `X-Praxis-Request`                   |
| 409    | username taken                                                |
| 413    | body too large                                                |
| 415    | wrong `Content-Type`                                          |
| 429    | throttled or busy (`Retry-After` set)                         |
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
  role          TEXT NOT NULL DEFAULT 'student'  -- 'admin' | 'student'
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

-- No module table: the PDF library is a folder on disk, not a schema.

login_attempts (
  bucket   TEXT PRIMARY KEY,            -- "user:<name>" | "register:ip:<sha256 prefix>"
  failures INTEGER NOT NULL,
  first_at INTEGER NOT NULL,
  last_at  INTEGER NOT NULL
)

-- One row per browser arrival. visitor_key is a random client token, never an
-- IP: the box's proxy collapses every caller to one address. user_id is null for
-- anonymous arrivals (the login screen), which are counted on purpose.
visits (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  at          INTEGER NOT NULL,
  visitor_key TEXT NOT NULL,
  user_id     INTEGER REFERENCES users(id) ON DELETE SET NULL
)
```

Schema is created with `CREATE TABLE IF NOT EXISTS` at boot — there is no
migration runner. Changing a table means writing an idempotent `ALTER`/migration
in `server/db.js` guarded by a check on the existing schema. `users.role` is
exactly that: added by an `ALTER TABLE` only when `PRAGMA table_info(users)`
does not already list it. Keeping it meant an older database still opened
unchanged while the column was unused; it now stores the admin dashboard's
`role`, defaulting to `student` so every pre-existing row stays a student.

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
2. `Origin` must match `Host`, or be listed in `ALLOWED_ORIGINS` (skipped when
   absent, which only affects non-browser clients that carry no cookie). The
   allow-list exists for a split deployment — SPA on Vercel, API behind a proxy
   on another host — where the browser's `Origin` is legitimately not this
   server's `Host`. It is empty by default, so same-origin behaviour is strict.
3. `X-Praxis-Request: 1` — a custom header a cross-origin HTML form cannot set,
   plus `Content-Type: application/json`, which forces a preflight.

**Brute force.** Auth failures are counted per account (`user:<name>`): 8
failures in 15 minutes → lockout with `Retry-After`. Counters are in SQLite so
they survive restarts and are shared by every process using the file. A coarse
in-memory limiter (40 auth requests / 5 min / account identity) additionally
stops one account from burning CPU on scrypt. Because rotating usernames could
bypass that account-keyed limiter, the self-hosted server also runs every
password hash and verification through a bounded scrypt concurrency gate
(4 active jobs, 12 queued): overflow is refused immediately with `429`,
`code: "busy"` and `Retry-After: 5` instead of piling up 32 MiB hash jobs.
Neither auth bucket is keyed by the client address: the self-hosted box
collapses every classroom caller to one bridge address, so IP-keyed auth
buckets would let one attacker lock out the whole school.

**Authenticated API budget.** Every authenticated read and write — progress,
notes, modules, polls and the admin routes — charges a per-account in-memory
bucket of 900 requests / 5 minutes. Exceeding it returns `429` with
`Retry-After`; another account on the same shared address keeps its own budget.

Account creation has its own per-address cooldown (one successful registration
/ 10 minutes), and anonymous visits have a per-address best-effort cap (120
requests / 10 minutes); those are the only address-keyed limits.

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
