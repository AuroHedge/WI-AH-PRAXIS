# Operations

## Environment

Copy `.env.example` to `.env`. Never commit `.env` (it is in `.gitignore`).

| Variable         | Default          | Meaning                                                            |
| ---------------- | ---------------- | ------------------------------------------------------------------ |
| `HOST`           | `127.0.0.1`      | Interface. Use `0.0.0.0` only when something in front terminates TLS. |
| `PORT`           | `8787`           | Port for the API and, in production, the SPA.                      |
| `DATA_DIR`       | `./server/data`  | Directory holding `praxis.sqlite` and `modules/`. Must be on a persistent volume. |
| `NODE_ENV`       | —                | `production` enables `dist/` serving, HSTS and the production CSP. |
| `SECURE_COOKIES` | `1` in production | Adds `Secure` to the session cookie. Set `0` only for local HTTP.  |
| `TRUST_PROXY`    | `0`              | Trust `X-Forwarded-For`. Enable only behind a proxy you control.    |
| `ALLOWED_ORIGINS`| —                | Comma-separated extra `Origin` hosts the CSRF check accepts. Only needed for a split deployment (SPA on Vercel, API elsewhere). |

Build-time variables, inlined into the bundle by Vite:

| Variable | Default | Meaning |
| -------- | ------- | ------- |
| `VITE_PRAXIS_RECOMMEND_URL` | — | Endpoint that may re-rank the local recommendation candidates. Unset means the local engine only, which is the normal case. Never put a secret here — the bundle is public. See [recommendations.md](recommendations.md). |

`secureCookies` defaults to on when `NODE_ENV=production`, so a local production
smoke test over plain HTTP needs `SECURE_COOKIES=0` or the cookie is never stored.

Request body ceiling is 512 KiB (`server/config.js`); progress payloads have a
tighter 8 KiB limit of their own.

### Adding module PDFs

There is no upload form and no admin role. There are two folders, and which one
you use decides whether a tester on Vercel can see the file.

**`public/modules` — committed, ships with the build.** This is the library that
exists on Vercel, where there is no server volume:

```bash
mkdir -p "public/modules/Гайды"
cp "Письмо на МЭ.pdf" "public/modules/Гайды/"
npm run modules:manifest      # required: refreshes page counts and sizes
git add public/modules && git commit
```

**`DATA_DIR/modules` — the developer's own folder, on disk.** Listed by
`/api/modules` and streamed through it; never committed, never present on Vercel:

```bash
# Title = filename, tag = subfolder chain. No restart needed.
cp "Essay structure.pdf"   server/data/modules/
cp "Linking words.pdf"     server/data/modules/Writing/
cp "Passage A.pdf"         server/data/modules/Reading/2024/
```

Both folders follow the same rules:

- A file shows up on the next request; the disk folder is walked each time, and
  the committed one is read from its manifest.
- Underscores become spaces and the first letter is capitalised; everything else
  in the name is left as written.
- Anything not ending in `.pdf`, hidden files (leading `.`) and symlinked
  directories are skipped. The walk stops at 4 levels deep.
- Deleting a file removes it from the library immediately. For the disk folder,
  its entry in the page-count cache (`.pages.json`) is simply never read again
  and is harmless; delete that file to start the cache over. For the committed
  folder, re-run `npm run modules:manifest`.
- Filenames are not sanitised on the way in — they are already the titles — so
  avoid characters your platform's filesystem rejects. Percent-encoding is
  handled by the id, not by the name on disk.

`npm run modules:manifest` fails on a PDF it cannot parse rather than writing a
null page count, so a broken file is caught before it is committed. The same
command is idempotent: running it on an unchanged folder rewrites the same bytes.

### Adding listening audio

Unlike the PDFs, audio is **build content**: it lives in `public/listening/`,
Vite copies `public/` into `dist/`, and it is served as a plain static file by
whatever hosts the build. So the change ships with a commit and a deploy.

```bash
# The path under public/listening is the track id.
cp listening-1.mp3 public/listening/municipal-2026-10-11/listening-1.mp3
```

Papers name the track as that path, without an extension:

```ts
audioFile: "municipal-2026-10-11/listening-1"
```

`listeningFileUrl()` appends `.mp3`. Static hosting also gives the player range
requests, so seeking a long track does not re-download it from the start.

Audio must stay in `public/`: `server/data` is gitignored and, more to the
point, a Vercel Function has no disk library — anything placed there would never
reach the beta deployment. A task whose file is missing renders a calm «Файл к
этому заданию пока не добавлен» card — that is the intended state for a paper
whose recording has not been recorded yet, not an error.

## Development

```bash
npm install
npm run dev:all
```

`dev:all` runs `scripts/dev.mjs`, which spawns the API (`node server/index.js`)
and Vite together and kills both when either exits. Vite proxies `/api` to
`127.0.0.1:8787` (`vite.config.ts`).

**Windows caveat:** `dev.mjs` spawns with `shell: true`, which breaks when the
Node binary path contains spaces. Run the halves separately:

```bash
npm run dev:api   # API on 127.0.0.1:8787
npm run dev       # Vite on localhost:5173
```

The API must be restarted after any change in `server/` — there is no watcher.

## Production

```bash
npm ci
npm run build       # tsc -b && vite build → dist/
NODE_ENV=production npm start
```

One process serves `dist/` and `/api/*` on `HOST:PORT`. The SPA falls back to
`index.html` for unknown extension-less paths, so client-side routing works on a
hard reload.

This is the shape that has **both** library folders: `DATA_DIR/modules` is read
from disk on request, so a new PDF appears without a rebuild, and
`public/modules` is served from `dist/` as static files. Listening audio and the
task papers ship the same way. The accounts, sessions and progress rows all live
in `DATA_DIR/praxis.sqlite`, so the process needs a writable, persistent disk and
a single long-lived instance.

**`npm run build` empties `dist/` first.** That is fine for everything Vite
generates, but two folders in `dist/` are *uploaded*, not built: `dist/papers/`
(the branded task PDFs from `scripts/build-paper-pdfs.py`) and `dist/modules/`
(the committed module library plus its manifest). Neither is in git — `dist` is
gitignored — so a plain rebuild deletes them and the papers and modules 404
until they are copied back.

On a machine that can build, upload the client bundle instead of building on the
server. Any build of the same commit is byte-identical apart from asset hashes,
and the server only needs the files the new `index.html` names:

```bash
scp dist/assets/* dist/index.html dist/theme-boot.js <deploy-user>@<server>:/srv/praxis/dist/
# then delete the previous build's index-*.{js,css} and pdf.min-*.js
```

`dist/assets/` is content-hashed, so the safe move is to replace the folder
rather than merge into it — a leftover `index-*.js` from an older build is dead
weight, and `dist/index.html` names exactly one bundle:

```bash
rm -rf /srv/praxis/dist/assets && tar -xzf /tmp/dist.tgz -C /srv/praxis/dist
```

The box does not supervise the process: `pkill -f 'node server/index.js'`
stops it, and until it is started again the domain returns 502. Restart it in
the same script, detached from the SSH session, with the production env
(`DATA_DIR` is the persistent volume, not the repo's `server/data`; bind the
loopback interface behind the TLS proxy):

```bash
cd /srv/praxis
NODE_ENV=production HOST=127.0.0.1 PORT=8787 DATA_DIR=/var/lib/praxis \
  SECURE_COOKIES=1 TRUST_PROXY=1 \
  nohup node server/index.js >> /srv/praxis.log 2>&1 &
```

Confirm with `https://<your-host>/healthz` → `{"ok":true}`; the API has
no `/api/health` route.

After any client-only deploy, `git fetch origin main && git reset --hard
origin/main` on the box too. A checkout left behind by one commit is how the
domain serves an old SPA against a newer API: the bundle is what the browser
runs, but the server's own copy of the repo is what a later in-place build
would compile.

If you do build in place, move both folders aside first:

```bash
mkdir -p /tmp/keep && cp -a dist/papers dist/modules /tmp/keep/
npm run build
cp -a /tmp/keep/papers /tmp/keep/modules dist/
```

A container with a 512 MB memory limit will be OOM-killed part-way through
`npm ci` or `vite build`, which leaves `node_modules` half-written. Recover with
`npm install` (it reconciles against the lockfile) rather than a second `npm ci`.

### The two hosts, and which one the domain points at

There are two live deployments, and **they do not update together**:

| Host                       | Built by                     | Updates on `git push`? |
| -------------------------- | ---------------------------- | ---------------------- |
| `<project>.vercel.app`     | Vercel, from the git remote  | yes                    |
| `<your-host>`              | the self-hosted box above    | **no**                 |

`<your-host>` resolves to the self-hosted container, not to Vercel. A pushed
commit therefore reaches Vercel and *not* the domain the students use: the box
stays on whatever it last checked out until someone pulls there. This has
already shipped a wrong build once — the domain served a commit two behind for
a day, so the 2024-25 papers looked absent from the live site while they were on
Vercel the whole time.

So a user-visible release is **two steps**, and the second is the one that
matters:

```bash
git push origin main                  # Vercel picks this up
ssh <deploy-alias> 'cd /srv/praxis && git fetch origin main && git reset --hard origin/main'
```

Reach the box through your own SSH alias or bastion configured outside this
repository; keep the host address, gateway port and key path in your private
SSH config rather than in checked-in docs.

Piping a script over stdin beats quoting inline commands — PowerShell mangles the
Cyrillic and nested quotes that server paths contain. Write the file with LF
endings, or its last line fails with `$'\r': command not found` after the rest
has already run:

```bash
ssh <deploy-alias> 'bash -s' < deploy.sh
```

After any build, confirm what the domain actually serves rather than trusting the
push:

```bash
curl -s https://<your-host>/ | grep -o 'assets/index-[^"]*'
```

A bundle hash that is not the one in the working tree's `dist/index.html` means
the domain is on an older deploy. The login page's "заданий на платформе" count
is the quickest human check: it reads the paper content itself, so a paper that
exists in git but is missing there means the bundle is stale.

### Vercel

`vercel.json` builds `dist/` and rewrites every non-API path to `index.html`.
Two facts drive the configuration:

1. **Vercel cannot host `server/` itself.** A Vercel Function has a read-only
   filesystem apart from `/tmp`, which is per-instance and discarded on every
   cold start. `node:sqlite` would open a database that disappears minutes
   later, so registering an account would "work" and then the account would be
   gone. `server/vercel/` is the answer: the same HTTP contract with Postgres
   standing in for the file, so login and cross-device progress both work
   without a second host. Set `DATABASE_URL` — see below.
2. **The native bindings have to be in the lockfile.** npm writes only the
   optional binaries for the platform it runs on, so a lockfile generated on
   Windows carries `@rolldown/binding-win32-x64-msvc` and no Linux counterpart.
   `npm ci` on Vercel's Linux builder then either fails outright
   (`EBADPLATFORM`) or installs no binding and breaks `vite build`. After any
   dependency change on Windows, run:

   ```bash
   node scripts/fix-lockfile-platforms.mjs
   ```

   It restores every platform's optional package (and anything those packages
   depend on) using the pins already in the lockfile. It is idempotent and
   prints nothing when the lock is already complete. Never add a
   platform-specific binding to `package.json` — the dependency that needs it
   already declares it as an optional dependency.

#### Running the API inside Vercel

A Vercel Function has no writable disk, so the SQLite backend cannot run there.
`api/index.js` therefore serves the API itself from `server/vercel/app.js`
when a database URL is set. Accounts come from a committed seed of password
**hashes**; sessions, progress and the key/value slots live in Postgres.

**Routing has a trap here, and it is not obvious.** A catch-all segment
(`api/[...path].js`) only matches a *single* level on Vercel: `/api/progress`
reached the Function while `/api/auth/login` was answered by the platform with
`x-vercel-error: NOT_FOUND`. Every important route except `/api/health` is two
levels deep, so the beta could not log in while the self-check looked healthy.
The deployment therefore uses `api/index.js` plus an explicit rewrite:

```json
{ "source": "/api/:path*", "destination": "/api/index?__p=:path*" }
```

`__p` carries the browser's path through the rewrite and `pathnameOf()` puts it
back. `api/[...path].js` remains as a one-line re-export so the single-level
paths keep working if the rewrite is ever skipped — it is not a second copy of
the dispatcher, which is how the `blobConfigured` import drifted and took the
whole Function down.

Two consequences of Vercel's routing order, which is **filesystem first, then
rewrites**:

- The rewrite cannot loop on its own target. `/api/index` is a real Function, so
  it is served from the filesystem and the `/api/:path*` rule never sees it.
- `/api/health`, `/api/stats` and `/api/progress` are real one-level files
  reachable through `api/[...path].js`, so the self-check keeps answering even
  if the rewrite is wrong. `__p` is ignored on those paths, so a stray
  `?__p=` cannot change which handler runs.

`scripts/test-vercel-rewrite.mjs` drives the entry the way the rewrite does, and
asserts that nested routes, a real login, the session cookie, progress, notes and
proxy forwarding all survive the path round-trip, and that a stray `__p` on a
filesystem route is ignored.

Create a Postgres database (Neon, Supabase, Vercel Postgres, or any
`postgres://` URL; the free tiers are ample for a beta). The simplest route is
**Vercel → Storage → Supabase → Connect**: the integration injects
`DATABASE_POSTGRES_URL` into the project, which the function reads automatically,
so no variable has to be copied by hand.

If you would rather set it yourself, the URL is resolved from the first of these
that is present:

| Variable                            | Notes                                   |
| ----------------------------------- | --------------------------------------- |
| `DATABASE_URL`                      | Ours; any provider.                     |
| `DATABASE_POSTGRES_URL`             | What the Supabase integration sets. Pooled. |
| `DATABASE_POSTGRES_PRISMA_URL`      | Supabase integration. Pooled.           |
| `DATABASE_POSTGRES_URL_NON_POOLING` | Supabase integration. Direct, port 5432. |

Prefer a **pooled** URL. Every warm Function instance opens its own pool of up to
four connections, so the direct port — the scarce budget on a free plan — is the
wrong thing to point a scaling deployment at.

That is the whole setup: the table and its index are created on first request.
Nothing else needs to be provisioned, and there is no CLI step to run against the
database by hand. A newly added variable only reaches the Function on the next
**redeploy**.

Order of precedence in `api/index.js`:

1. `PRAXIS_API_ORIGIN` set → forward to that host (the shape below).
2. A Postgres URL found → serve the serverless API.
3. Neither → `501` with `code: "api-not-configured"`.

The order is about *storage*, not about routing: `/api/*` reaches `api/index.js`
through the rewrite described above in all three cases.

`GET /api/health` reports which of these is live, and answers even in case 3:

```json
{ "ok": true, "store": "postgres", "source": "DATABASE_POSTGRES_URL", "accounts": 34 }
```

`store: "none"` means logins will 501 — the route still answers 200 there, so
read `ok`, not the status. `source` names the variable the URL came from and
never echoes the URL itself.

**`ok` means the database answered, not that a URL exists.** The probe runs
`SELECT 1 FROM kv` through the real store. That distinction was learned the hard
way: the deployment once reported `ok: true, store: "postgres", accounts: 34`
while every query failed and login returned 500, because the check only looked at
the environment. When the probe fails the response carries a classified reason:

| `storeError`                             | Likely cause                                        |
| ---------------------------------------- | --------------------------------------------------- |
| `connection-refused`                     | URL points at a host/port nothing is listening on.  |
| `host-not-found`                         | DNS name in the URL is wrong.                       |
| `connection-timeout`                     | Network or provider-side block.                     |
| `tls-verify-failed`                      | TLS certificate rejected by `pg`.                   |
| `bad-password`                           | `28P01` — credentials in the URL are wrong.         |
| `no-database`                            | `3D000` — the database named in the URL is absent.  |
| `no-table`                               | `42P01` — could not create `kv` (read-only role?).  |

The unredacted error is written to the deployment's Function logs, never to the
public response, because the message can contain the database host.

### Closing the `kv` table to the Data API

Supabase's Data API publishes every table in the `public` schema over HTTPS to
anyone holding the project URL. `kv` is not only app data — it holds session
records (`sessions/<sha256>`), progress, poll answers, login stamps, and the
password hashes of every account that registered or changed a password
(`users/<key>`). On 22 Nov 2026 Supabase reported it as publicly readable and
writable because Row-Level Security was off. That was accurate.

```bash
npm run db:secure                      # dry run: reports the state, changes nothing
npm run db:secure -- --apply           # enable RLS, revoke anon/authenticated
npm run db:secure -- --apply --kill-sessions   # ...and invalidate every session
```

The script refuses to run when enabling RLS would break the app, which is the
only genuinely dangerous outcome here. It reads the connecting role, the table
owner and `BYPASSRLS` first; RLS does not apply to any of those, so the app —
which connects with `pg` as the owner and never uses the Data API — is
unaffected while the public path closes. After applying it re-reads the result
and runs the app's own `SELECT 1 FROM kv` rather than reporting success.

**Do not use `FORCE ROW LEVEL SECURITY`.** It applies RLS to the table owner
too, and the app would lose access to its own table immediately.

**Do not add a `CREATE POLICY`.** With RLS on and no policy the default is deny,
which is the intent; a policy that grants anything re-opens the path being
closed. The grants to `anon` and `authenticated` are revoked as well, so the
table is not even addressable through the API.

Why session invalidation is a separate flag: a session token is stored as a bare
SHA-256, not an HMAC (`server/crypto.js`), so anyone who could read the table
could insert a row under a hash of their choosing and set that cookie. Closing
the API does not retract a token already copied out. Deleting the rows is the
only way to be certain none survived, but it logs out every tester — so it is
never implied by `--apply`. `db/incident-sessions.sql` has the same statements
for the Supabase SQL editor, including the counts to look at first.

**Rotate the database password afterwards** (Settings → Database in Supabase,
then update `DATABASE_POSTGRES_URL` in Vercel). SQL cannot do this, and the
password is worth assuming exposed for the same reason the sessions are.

`npm run test:rls` pins the guard's decisions — owner versus anon versus
superuser, and the difference between "RLS enabled" and "RLS forced".

**Accounts on that deployment** come from `server/vercel/accounts.seed.json`,
which is generated from the SQLite user table:

```bash
node scripts/export-accounts.mjs
```

Run it after `scripts/create-accounts.mjs` and commit the result. The file holds
scrypt hashes, never plaintext, so committing it does not publish a password.
Registration, password changes and account deletion write an override row into
Postgres, so they persist across restarts and devices.

**Who owns what on a seeded account.** This is the one rule to know before
changing a role, because getting it wrong shipped an outage:

| fact           | owner                                   |
| -------------- | --------------------------------------- |
| `username`     | the seed                                |
| `role`         | the seed                                |
| `createdAt`    | the seed                                |
| `passwordHash` | an override row, when one exists        |
| `deleted`      | an override row                         |

An override row is written by spreading the account as it was at the time, so it
freezes whatever `role` that moment saw. `e_arakelyan` first logged in as a
student, which wrote `users/e_arakelyan` with `role: "student"`; the seed later
promoted her, but the override won the lookup, so the deployment answered 403 on
every admin route — and nothing on the row looked wrong. The lookup in
`server/vercel/app.js` now takes identity and role from the seed and only the
credential from the override, so a promotion or a demotion takes effect on the
next request with no database edit.

The local SQLite has the same split at a coarser grain: it is still a copy, but
`npm run accounts:import` now syncs `role` as well as adding missing accounts
(it still never touches a hash or deletes anyone). Run it after promoting
someone in the seed, or localhost will disagree with the deployment about who is
an admin. Note that `accounts:export` writes the seed *from* local, which is the
wrong direction whenever local is behind — importing is usually what you want.


**TLS is configured in one place, `tlsOptionsFor()` in `server/vercel/kv.js`.**
Two `pg` behaviours make this necessary, and both produce the same symptom —
every query fails while routes that never touch the database keep working:

1. `ConnectionParameters` merges the parsed connection string *over* the options
   object, so an `ssl` option is silently overridden by a `?sslmode=` in the URL.
2. `pg` 8.23 treats `sslmode=require` as an alias for **verify-full**. Supabase's
   pooler serves a chain signed by its own CA, which is not in Node's trust
   store, so `require` fails with `SELF_SIGNED_CERT_IN_CHAIN`.

The SSL parameters are therefore stripped from the URL and a single `ssl` value is
passed alone. `sslmode=require` (and a bare hosted URL) means encrypted with the
chain unverified, which is libpq's meaning; `sslmode=verify-full` is honoured as
written; `sslmode=disable` and localhost turn TLS off.

To check the serverless API without deploying:

```bash
node scripts/test-vercel-api.mjs      # full flow, in-memory store
node scripts/test-postgres-store.mjs  # the Postgres store's SQL, via pg-mem
node scripts/test-vercel-entry.mjs bp-tester-1 <password>   # a seeded account
```

`test-vercel-api.mjs` imports `api/index.js` on the way in. That is not
incidental: the flows talk to `handleApi` directly, so a stale named import in
the deploy entry would leave every other assertion green while the real Function
failed to load before reaching a single route.

#### Pointing Vercel at a real API

A separate Node host still works and is the only shape that keeps the PDF
library (`DATA_DIR/modules`). Set these in the Vercel project:

| Variable            | Value                                                        |
| ------------------- | ------------------------------------------------------------ |
| `PRAXIS_API_ORIGIN` | Public origin of the Node server, e.g. `https://api.praxis.example.com` |

and these on the API host:

```bash
DATA_DIR=/var/lib/praxis          # persistent volume
NODE_ENV=production
TRUST_PROXY=1                     # the API sits behind Vercel's proxy
ALLOWED_ORIGINS=praxis.vercel.app # the Vercel deployment host(s), no scheme
```

The browser only ever talks to the Vercel origin, so the `HttpOnly;
SameSite=Strict` cookie stays first-party and no CORS headers are involved.
`ALLOWED_ORIGINS` exists purely because the API sees the browser's `Origin`
(`https://praxis.vercel.app`) while its own `Host` is the API host — without it
every state-changing request fails with 403.

#### What the serverless shape does not have

The **disk** library is a folder on a server volume. There is no volume here, so
`/api/modules` answers with an empty list. The page is not empty, though: it
merges that list with the committed catalogue in `public/modules`, which ships in
`dist/` and is served from the CDN — the same route listening audio and the task
papers take. Add material there (`npm run modules:manifest`), not to
`DATA_DIR/modules`, if a tester should see it.

Papers, grading, XP, history and progress are all unaffected too.

Two other differences, both deliberate:

- **Throttling is coarser.** The failure counter and the registration cooldown
  live in Postgres, so they survive across instances, but the in-process request
  limiter only sees one warm instance at a time. Auth limiter buckets are keyed
  per account rather than per IP, for the same shared-address reason as the
  SQLite backend. The bounded scrypt concurrency gate and the per-account
  900 requests / 5 minutes authenticated API budget are self-hosted process
  guards and are not part of the Vercel Function.
- **The session is a database row, not a signed token**, so revoking a session
  (logout, password change, account deletion) takes effect immediately
  everywhere. That is the same behaviour as the SQLite backend.


### Analytics

`@vercel/analytics` is mounted at the router root
(`src/app/AnalyticsGate.tsx`) so `/login` is measured too. `vite.config.ts`
bakes `__VERCEL__` in from the `VERCEL` environment variable and the component
is skipped on self-hosted builds, where `/_vercel/insights/script.js` would only
404 through the SPA fallback. Nothing to configure: enable Web Analytics for the
project in the Vercel dashboard.

### TLS

The Node process does not terminate TLS. Put nginx or Caddy in front:

```caddy
praxis.example.com {
    reverse_proxy 127.0.0.1:8787
}
```

Then keep `HOST=127.0.0.1`, set `NODE_ENV=production`, and set `TRUST_PROXY=1`
only if the proxy overwrites `X-Forwarded-For` (otherwise clients can spoof
their address for the registration cooldown and the best-effort visit cap; auth
throttling itself is keyed per account, not per IP).

Minimum nginx equivalent:

```nginx
location / {
    proxy_pass http://127.0.0.1:8787;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $remote_addr;   # overwrite, not append
}
```

`Host` must reach the app unchanged: the CSRF check compares the request `Origin`
host against it.

## Data and backups

All state is one SQLite file in `DATA_DIR`, in WAL mode. Copy it with SQLite's
own backup command rather than `cp` — a plain copy of a live WAL database can
miss the write-ahead log:

```bash
sqlite3 server/data/praxis.sqlite ".backup '/backup/praxis-$(date +%F).sqlite'"
```

Restore by stopping the server and replacing `praxis.sqlite` (delete any stale
`-wal` / `-shm` files alongside it).

On the Vercel deployment the same rows live in Postgres instead. The store is a
single `kv` table (`key`, `value`, `updated_at`), so a `pg_dump` is the whole
backup:

```bash
pg_dump "$DATABASE_URL" --table=kv > /backup/praxis-kv-$(date +%F).sql
```

The accounts your beta testers were given are in `server/vercel/accounts.seed.json`
(hashes only), so even a total loss of the database does not lose the ability to
sign in — it loses progress, history and any account registered through the app.

**Module PDFs are not in the database.** The library is the folder itself —
`DATA_DIR/modules/`, with the page-count cache beside it. Listening recordings
are not in the database either, but they are not on the volume either: they ship
in `public/listening/` and are rebuilt from the repository on every deploy, so
they need no backup of their own.

```bash
sqlite3 server/data/praxis.sqlite ".backup '/backup/praxis-$(date +%F).sqlite'"
tar -czf /backup/praxis-media-$(date +%F).tar.gz -C server/data modules
```

Restoring the database without this directory leaves the library empty;
restoring the directory without the database still leaves every PDF readable,
because nothing references them from SQL. The `.pages.json` cache is optional
either way.

`server/data/` and `*.sqlite*` are gitignored. Losing the volume loses every
account, every progress row and every module PDF; nothing is replicated
anywhere. `server/vercel/accounts.seed.json` is the deliberate exception — it is
committed, because it is what makes the seeded accounts exist on the Vercel
deployment, and it holds hashes only.

Pruning runs on a timer: expired sessions and throttle buckets older than 24
hours are deleted. There is no automatic backup. On the serverless deployment
nothing prunes the `kv` table, so an expired session is rejected on read but its
row stays until deleted:

```sql
DELETE FROM kv
 WHERE key LIKE 'sessions/%'
   AND (value->>'expiresAt')::bigint < (extract(epoch FROM now()) * 1000)::bigint;
```

### Creating accounts

Accounts are made on the host that owns the database, not in the browser: there
is no self-service invite flow. `scripts/create-accounts.mjs` inserts them with
the same scrypt hashing the API uses and prints each password once.

```bash
# 29 testers, bp-tester-1 … bp-tester-29
node scripts/create-accounts.mjs --prefix bp-tester- --count 29

# named staff accounts with a role
node scripts/create-accounts.mjs --role admin <admin-one> <admin-two>

# rotate passwords that were lost after the first run
node scripts/create-accounts.mjs --reset --prefix bp-tester- --count 29

# against a mounted volume
DATA_DIR=/srv/praxis/data node scripts/create-accounts.mjs --prefix bp-tester- --count 29
```

Names that already exist are skipped, never reset, so a repeated run cannot
silently change a tester's password. `--reset` is the deliberate exception: it
mints a fresh password for an existing name. Without it the passwords are not
recoverable afterwards — if one is lost, either re-run with `--reset` or delete
the row and create the account again.

`role` now gates real routes: `/api/admin/*` (accounts, metrics, polls) refuses
anything that is not `admin`, on the server rather than in the UI. The seed owns
the role for a seeded account — see the ownership table above — and
`npm run accounts:import` pushes it into local SQLite.

To check a generated list against a running API before handing it out:

```bash
node scripts/verify-accounts.mjs accounts.tsv   # username<TAB>password per line
```

## Troubleshooting

**`npm run dev:all` exits immediately on Windows.**
Node's path contains spaces. Use the two-terminal setup above.

**`ExperimentalWarning: SQLite is an experimental feature`.**
Expected on Node 22. Harmless.

**`ERR_UNKNOWN_BUILTIN_MODULE: node:sqlite` / `DatabaseSync is not a constructor`.**
Node is older than 22.5. Upgrade; there is no fallback dependency.

**Login succeeds but every request is 401.**
The cookie was not stored. Over plain HTTP with `NODE_ENV=production`, `Secure`
is on — set `SECURE_COOKIES=0` or serve over HTTPS.

**Every state-changing request returns 403.**
Either the `Origin` host does not match `Host` (a proxy rewriting `Host`, or a
different port), or the `X-Praxis-Request` header is missing. Only the frontend
client and `curl` with the header set will pass. On a split deployment the
browser's `Origin` is the SPA host while `Host` is the API host, so list the SPA
host in `ALLOWED_ORIGINS`.

**Vercel build: `EBADPLATFORM … @rolldown/binding-win32-x64-msvc`.**
The lockfile was generated on Windows and pins a Windows-only native binary.
Run `node scripts/fix-lockfile-platforms.mjs`, commit the updated
`package-lock.json`, and never list `@rolldown/binding-*` in `package.json`.

**Vercel build: `Cannot find module '@rolldown/binding-linux-x64-gnu'` or the
same message for `lightningcss`.**
Same cause, later symptom: the lockfile has the Windows entries but no Linux
ones, so `npm ci` succeeds while installing no native binding. The fix is the
same script.

**`/api/stats` shows fewer answers than expected.**
It sums `sectionAnswered` snapshots across progress rows. Answers themselves are
never stored, and a paper that was never saved contributes nothing.

**Progress resets to zero after a reload.**
Expected for answers — they are in-memory only. Position and clock should survive
via the 900 ms debounce plus the `pagehide` flush; if position is lost too, check
that `PUT /api/progress/...` returns 204 and that the payload is under 8 KiB.

**The focus timer keeps counting after a reload, or jumps.**
That is by design: the store persists a wall-clock `deadline`, so it re-bases on
load. If it jumps backwards, two devices are writing the same `notes/focus` slot
and the newer `updatedAt` wins.

**Vite shows a blank page in production.**
`NODE_ENV` is not `production`, so `serveStatic` returns JSON 404s. Set it, or
run `npm run preview`.

**Build fails with a huge TypeScript error in content.**
A prompt or question shape does not satisfy `Paper`. Content is typechecked as
part of `tsc -b`.

## Checking a deployment

```bash
curl -s http://127.0.0.1:8787/api/stats
# {"users":1,"answers":6}

curl -sI http://127.0.0.1:8787/ | head -20
# expect CSP, X-Content-Type-Options, Referrer-Policy, X-Frame-Options
```

Then load the app, register, start a mock, answer one item, reload and confirm
the position and clock survived.

### The CSP is strict, and it bites in production only

`script-src 'self'` and `font-src 'self'` mean anything external or inline is
blocked **without any visible breakage** — the page still renders, just wrong.
Two bugs already came from this:

- fonts came from a Google Fonts `@import` and were silently dropped, so the
  whole type system fell back to system fonts. They are self-hosted now; see
  [design-system.md](design-system.md#self-hosted-fonts).
- the theme bootstrap was an inline `<script>`, so it never ran and dark-mode
  reloads flashed light. It lives in `public/theme-boot.js` now and also sets
  the saved reading size for the same reason.

When adding a script, a font, or a third-party widget, check the browser console
against a **production build** (`npm run build && NODE_ENV=production npm start`),
not just the Vite dev server — dev has no CSP at all.

