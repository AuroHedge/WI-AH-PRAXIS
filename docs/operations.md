# Operations

## Environment

Copy `.env.example` to `.env`. Never commit `.env` (it is in `.gitignore`).

| Variable         | Default          | Meaning                                                            |
| ---------------- | ---------------- | ------------------------------------------------------------------ |
| `HOST`           | `127.0.0.1`      | Interface. Use `0.0.0.0` only when something in front terminates TLS. |
| `PORT`           | `8787`           | Port for the API and, in production, the SPA.                      |
| `DATA_DIR`       | `./server/data`  | Directory holding `praxis.sqlite` **and `modules/`**. Must be on a persistent volume. |
| `NODE_ENV`       | —                | `production` enables `dist/` serving, HSTS and the production CSP. |
| `SECURE_COOKIES` | `1` in production | Adds `Secure` to the session cookie. Set `0` only for local HTTP.  |
| `TRUST_PROXY`    | `0`              | Trust `X-Forwarded-For`. Enable only behind a proxy you control.    |

`secureCookies` defaults to on when `NODE_ENV=production`, so a local production
smoke test over plain HTTP needs `SECURE_COOKIES=0` or the cookie is never stored.

Request body ceiling is 512 KiB (`server/config.js`); progress payloads have a
tighter 8 KiB limit of their own.

### Adding module PDFs

There is no upload form and no admin role. The library behind `/modules` **is**
the folder `DATA_DIR/modules`:

```bash
# Title = filename, tag = subfolder chain. No restart needed.
cp "Essay structure.pdf"   server/data/modules/
cp "Linking words.pdf"     server/data/modules/Writing/
cp "Passage A.pdf"         server/data/modules/Reading/2024/
```

- A file shows up on the next request; the list walks the folder each time.
- Underscores become spaces and the first letter is capitalised; everything else
  in the name is left as written.
- Anything not ending in `.pdf`, hidden files (leading `.`) and symlinked
  directories are skipped. The walk stops at 4 levels deep.
- Deleting a file removes it from the library immediately. Its entry in the
  page-count cache (`.pages.json`) is simply never read again and is harmless;
  delete that file to start the cache over.
- Filenames are not sanitised on the way in — they are already the titles — so
  avoid characters your platform's filesystem rejects. Percent-encoding is
  handled by the id, not by the name on disk.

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

### TLS

The Node process does not terminate TLS. Put nginx or Caddy in front:

```caddy
praxis.example.com {
    reverse_proxy 127.0.0.1:8787
}
```

Then keep `HOST=127.0.0.1`, set `NODE_ENV=production`, and set `TRUST_PROXY=1`
only if the proxy overwrites `X-Forwarded-For` (otherwise clients can spoof their
IP and evade the per-IP throttle).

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

**Module PDFs are not in the database.** The library is the folder itself —
`DATA_DIR/modules/`, with the page-count cache beside it. Back up both:

```bash
sqlite3 server/data/praxis.sqlite ".backup '/backup/praxis-$(date +%F).sqlite'"
tar -czf /backup/praxis-modules-$(date +%F).tar.gz -C server/data modules
```

Restoring the database without this directory leaves the library empty;
restoring the directory without the database still leaves every PDF readable,
because nothing references them from SQL. The `.pages.json` cache is optional
either way.

`server/data/` and `*.sqlite*` are gitignored. Losing the volume loses every
account, every progress row and every module PDF; nothing is replicated
anywhere.

Pruning runs on a timer: expired sessions and throttle buckets older than 24
hours are deleted. There is no automatic backup.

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
client and `curl` with the header set will pass.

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

