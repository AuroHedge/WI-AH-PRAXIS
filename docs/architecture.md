# Architecture

## Shape of the system

Two processes in development; one in production, or a static host plus that one
process when the frontend is on Vercel.

```
dev
  Vite :5173  ──proxy /api──▶  Node API :8787 ──▶ server/data/praxis.sqlite
  (React SPA)

prod, self-hosted
  Node API :8787 ──▶ dist/ (built SPA)
                 └─▶ server/data/praxis.sqlite

prod, Vercel frontend + separate API host
  Vercel (dist/ + api/index.js) ──/api/*──▶ Node API ──▶ praxis.sqlite

prod, all on Vercel
  Vercel (dist/ + api/index.js) ──▶ serverless API ──▶ Postgres (kv table)
```

A self-hosted deployment uses the **self-hosted** shape: its DNS points at the
box, not at Vercel. The Vercel project is a second, independent deployment of
the same commit. Nothing keeps them in step — see "The two hosts" in
`operations.md`.

In the self-hosted production shape the SPA and the API share an origin, so the
session cookie needs no CORS dance and `SameSite=Strict` works as intended. Both
Vercel shapes keep that property by running the API behind the same origin — as
a proxy to a Node host, or inside the Function itself with Postgres standing in
for the SQLite file — so the browser never makes a cross-origin API request. The
proxied shape does need `ALLOWED_ORIGINS` on the API host because it sees the
Vercel host in `Origin` but its own host in `Host`. There is no CDN and no cache
layer in front of the API — every API response is `Cache-Control: no-store`.

## Runtime pieces

| Piece            | Technology                               | Notes                                    |
| ---------------- | ---------------------------------------- | ---------------------------------------- |
| SPA              | React 19, TypeScript, Vite 8             | `BrowserRouter`, no SSR                  |
| Routing          | `react-router-dom` v7                    | `src/app/Router.tsx`                     |
| API              | `node:http` + a hand-rolled router        | `server/index.js`                        |
| Database         | `node:sqlite` (`DatabaseSync`), WAL mode  | `server/db.js`                           |
| Auth             | scrypt + opaque session tokens            | `server/crypto.js`, `server/sessions.js` |
| Analytics        | `@vercel/analytics`                       | `src/app/AnalyticsGate.tsx`, Vercel only  |
| Icons            | `@phosphor-icons/react`                   |                                          |
| Styling          | Hand-written CSS with custom properties   | `src/design/`, no CSS framework           |

There are no runtime dependencies beyond React, React Router and Phosphor. The
backend imports only Node built-ins, which is why it starts instantly and has no
lockfile of its own.

## Request flow

### Page load

1. `index.html` runs a blocking script (`public/theme-boot.js`) that reads
   `praxis-theme` and `praxis-reading` from `localStorage` and sets
   `<html data-theme>` / `<html data-reading>` **before** first paint, so the
   correct palette and text size are applied without a flash.
2. `src/main.tsx` imports the design CSS in a fixed order (tokens → typography →
   glass → stroke → motion → globals → page), then mounts `Router`.
3. `App.tsx` is a thin wrapper over `Layout`; `Router.tsx` owns the route table.
4. `AuthProvider` calls `GET /api/auth/me`. While that is in flight the status is
   `"loading"` and `RequireAuth` holds the screen, because rendering a guarded
   page early could let a view save its default position over the downloaded one
   (see `hydrateAccount` in `src/auth/AuthContext.tsx`).
5. On success, `hydrateProgress()` and `hydrateFocus()` run in parallel, then the
   route renders.

### API call

All frontend requests funnel through `request()` in `src/lib/api.ts`:

- same-origin, `credentials: "same-origin"`, `cache: "no-store"`;
- every non-GET request carries `X-Praxis-Request: 1` and
  `Content-Type: application/json`;
- a non-2xx response becomes an `ApiError` carrying `status`, a Russian message
  and an optional machine-readable `code`.

The server side of the same contract is `assertAuthRequest()` in
`server/index.js` (origin check + CSRF header), and every route handler is
wrapped so a thrown `HttpError` becomes `{ error, code }` with the right status.

## State ownership

Nothing important lives in a React component's local state alone.

```
            ┌──────────────────────────────┐
  server    │ progress table  (per paper)  │◀──┐
            │ notes table     (per slot)   │◀─┐│
            └──────────────────────────────┘  ││
                                              ││
            ┌──────────────────────────────┐  ││
  browser   │ src/lib/storage.ts  (cache)  │──┘│  900 ms debounce,
            │ src/lib/focusStore.ts        │───┘  15 s max wait
            └──────────────────────────────┘
```

- **`storage.ts`** — paper position, clock, bookmarks and answered counters.
  Reads are synchronous from an in-memory `Map` because views call them during
  render. Writes hit the cache immediately, mirror to `localStorage`, and flush
  to `PUT /api/progress/:paperId` on a 900 ms debounce with a 15 s ceiling (a
  plain trailing debounce would never fire during a running mock, because the
  clock changes every second).
- **`focusStore.ts`** — the focus timer and checklist, backed by
  `GET/PUT /api/notes/focus`. It also persists locally and syncs on a 1.2 s
  debounce. A running session stores a wall-clock `deadline`, so a backgrounded
  tab, a reload or a second device resume on time instead of drifting.
  `mode: "plain" | "pomodoro"` decides what a finished session does: plain stops
  at zero, Pomodoro hands over to a short break (or a long one every fourth
  work round) and re-arms the clock itself.
- **`levelStore.ts`** — lifetime level counters, backed by
  `GET/PUT /api/notes/level` with a `localStorage["praxis-level-v1"]` mirror, the
  same pair the focus timer uses. Three counters: `answered` (unbounded),
  `solved` (mastered task keys, lifetime-once), `focusMinutes`. Merges take the
  max per counter, because counters only ever go up. XP is paid by `awardRun()`,
  called once when an attempt is **checked** — never while answers are being
  made — and guarded by an in-memory `paidRuns` set so a second check of the same
  run pays nothing.
- **`attemptStore.ts`** — the checked-run log, backed by
  `GET/PUT /api/notes/attempts` plus a `localStorage["praxis-attempts-v1"]`
  mirror. Unlike the counters, attempts are discrete events, so hydration unions
  by `id` rather than taking a max. Capped at 10 mock + 20 practice rows and then
  trimmed to fit 28 KB, because the server slot is 32 KB.
- **`reviewStore.ts`** — the id of the attempt currently being reviewed. Tiny,
  in memory, and deliberately not persisted: a reload should return to the paper,
  not to a stale key view.
- **`listeningPlayer.ts`** — one shared `HTMLAudioElement` for the whole paper,
  keyed by track URL, so switching from Task 1 to Task 2 keeps the recording
  playing. The player card attaches on mount and releases on unmount; the
  release is deferred one macrotask so the next card reclaims the element in the
  same React pass, and lands (pausing) only when a page without a player
  follows. `stopListening()` fires when the paper unmounts or is checked.
- **`trajectory.ts`** — pure aggregation for `/progress`: accuracy points,
  14-day day buckets, per-section accuracy split by `Attempt.layout`, and the
  streak/summary. Takes `now` as an argument; covered by
  `scripts/test-trajectory.mjs`.
- **`levels.ts`** — pure maths, no state: `xpFrom()` applies the mixed
  coefficient and `levelProgress()` resolves XP to `{ level, title, xpToNext,
  progress }`. The ladder is a formula (`xpForLevel`) rather than a table, so it
  is unbounded; the curve is geometric (`XP_BASE · growth^k`, 1.2× per level), so
  every rung costs more than the last. Titles are eight Latin ranks (`Tiro` …
  `Laureatus`) and then numbered. `grading.ts` checks answers against the key
  already in the content — silently, since showing correctness mid-paper would
  leak the key.
- **`password.ts`** — pure: `PASSWORD_MIN` / `PASSWORD_MAX`, the UI hint, and
  `checkPassword()`. It mirrors `server/validate.js` so a form can reject a weak
  password before the round trip; the server remains the authority.
- **`theme.ts`** — module-level store read through `useSyncExternalStore`, so
  any component can read the theme without prop drilling.

All account stores re-hydrate on login and are cleared on logout
(`resetProgressCache`, `resetFocusCache`, `resetLevelCache`,
`resetAttemptCache`), because the local mirror belongs to the account that was
signed in.

## Answers are not persisted

By design, `userAnswer` exists only in the mounted `PaperView`. Surviving a
reload is not a goal: the mock is meant to be sat in one sitting. What *is*
persisted is a snapshot of how many questions were answered per section
(`sectionAnswered: number[]`), which is enough for dashboard progress without
storing the answers themselves.

The one exception is the **checked** run: pressing «Проверить» writes an
`Attempt` row into `attemptStore` (counts plus a clipped per-question outcome,
answers truncated to 120 characters). That is a record of a finished run, not a
draft — before the check, nothing about the answers leaves the tab.

This decision shapes several things:

- there is no end-of-paper review screen for an *unchecked* run;
- checking is a one-way door: keys appear, the surface goes `inert`, and the only
  way on is «Ещё раз», which starts a genuinely fresh run (`restartRun()`);
- re-opening a paper before checking starts with blank answers but the same
  position and clock;
- `getCombinedStats()` merges the timed mock and every practice slot by taking
  the larger answered count per section, so practice runs still move the
  dashboard forward.

## Content is code

Papers live in `src/content/papers/*.ts` as typed objects and are registered in
`src/content/index.ts`. They are bundled at build time — no CMS, no fetch. The
trade-off is deliberate: content is versioned with the code, typechecked, and
cannot drift from the renderer that understands its markup. Adding a paper means
editing one array and redeploying. Shared task shapes are built with
`src/content/papers/authoring.ts` rather than hand-written objects, and a renamed
paper keeps its old ids in `legacyIds` so stored progress still resolves. See
[content.md](content.md).

## Directory map

```
api/                    Vercel Function: proxy, serverless API, or 501
server/                 API (Node built-ins only)
  index.js              router, auth, progress/notes, static SPA
  config.js             env-driven config; no secrets read here
  db.js                 SQLite handle, schema, WAL pragmas, pruning
  modules.js            PDF library: folder scan, stream with Range
  moduleNames.js        title/tag rules, shared with the manifest builder
  vercel/app.js         the same routes as a Vercel handler (no disk)
  vercel/kv.js          key/value store: Postgres, or memory for tests
  vercel/accounts.seed.json  committed scrypt hashes of the beta accounts
  sessions.js           issue / resolve / revoke sessions, cookie handling
  crypto.js             scrypt password hashing, token hashing, sha256
  http.js               HttpError, JSON/cookie helpers, CSRF, security headers
  throttle.js           SQLite-backed failure throttle
  rateLimit.js          shared rate-limit constants, fixed-window limiter, scrypt gate
  validate.js           username/password rules
scripts/dev.mjs         run Vite + API together
scripts/fix-lockfile-platforms.mjs  restore cross-platform optional bindings
src/
  app/                  Router, Layout, AnalyticsGate, layout.css
  auth/                 AuthProvider, AuthContext, RequireAuth
  components/           Notifications, PdfReader, BetaRibbon, LevelUp, cards
  content/              papers, resources, notifications, release metadata
  design/               tokens, typography, glass, stroke, motion
  exam/                 empty placeholder files (see contributing.md)
  layout/Sidebar/       navigation rail and its timer
  lib/                  api client, stores, XP, parsing and formatting helpers
  styles/               globals, page scaffold, utilities, animations
  types/                Paper, Question, attempt, pdf.js shims
  views/                one file + one stylesheet per page
docs/                   this documentation
vercel.json             Vercel build, SPA rewrite, security headers
```

## Design decisions worth knowing

**One process, one file.** A single SQLite file and a single Node process mean a
deploy is "copy `dist/`, restart, keep the volume". No migrations service, no
connection pool, no cold starts. The ceiling is a few thousand concurrent users
on modest hardware; that is far above the realistic audience for an olympiad
trainer, so the simplicity is a feature rather than a compromise.

That file is also why the API cannot run on a serverless host *as it stands*: a
Function gets a read-only filesystem plus a per-instance `/tmp`, so a SQLite file
there would lose every account on the next cold start. Rather than give up the
single-origin deployment, `server/vercel/` reuses the same route handlers with
Postgres as the store (`DATABASE_URL`, or the `DATABASE_POSTGRES_*` names a
Supabase integration injects) — the SQLite backend stays the default for a real
host, and `api/index.js` picks proxy → serverless → `501`. Keeping the K/V
shape (a `kv` table keyed by path) rather than a relational schema is what lets
both backends share the handlers without a second data model. The folder
libraries (modules, listening) are the one thing the serverless shape cannot
offer from disk — so the parts a tester must see ship as static build artefacts
in `public/` (`modules/`, `listening/`, `papers/`) and the disk folders remain a
local-only source.

**Session tokens, not JWTs.** The session is 32 random bytes in an `HttpOnly`
cookie; the database stores only its SHA-256. That makes revocation trivial
(delete the row), keeps the token out of JavaScript, and avoids the JWT
revocation problem entirely.

**Throttling in SQLite.** Failure counters live in `login_attempts` rather than
in process memory, so a restart does not reset a lockout and multiple processes
sharing the file enforce the same limit. Auth buckets are keyed per account,
not per client address, because the production proxy collapses every caller to
one bridge address; a per-IP bucket would let one attacker lock out the whole
school. On the self-hosted process, a bounded scrypt gate caps concurrent
password work and a per-account API limiter (900 requests / 5 minutes) bounds
authenticated traffic without penalising other students behind the same proxy.

**PDFs are files, and the folder is the catalogue.** A module file can be tens of
megabytes; storing bytes as a BLOB would make every list query read the whole
library through SQLite, grow the WAL without bound, and force a full read before
a ranged response could be served. Keeping them as plain files means listing is a
directory walk, opening is a file stream with `Range`, and a backup is a folder
copy. There is no catalogue to drift: the filename is the title and the subfolder
is the tag, so adding a file *is* the write and there are no two things to keep in
sync. The trade-off is that ordering and free-form notes are not expressible —
the folder name is the only metadata — which is the right trade for a course
library that one person curates.

**CSS custom properties over a framework.** The theme is a set of variables on
`:root` and `[data-theme="light"]`. Everything "white at 8%" is written as
`rgba(var(--fg-rgb), .08)`, so flipping `--fg-rgb` flips the whole interface.
A utility framework would have re-implemented the same idea with worse ergonomics
for this size of project.

**pdf.js for parsing, nothing else.** The reader is 40 kB of hand-written React
around a lazy-loaded `pdfjs-dist` chunk; the alternative — a prebuilt viewer — would
ship its own toolbar, its own CSS and its own opinions about the page. All the
library needs is "render these pages, let me page and zoom", and that is less
code than configuring someone else's viewer. The engine is loaded with a dynamic
`import()` behind `src/lib/pdf.ts`, so the 1.6 MB worker never reaches a student
who does not open a module.
