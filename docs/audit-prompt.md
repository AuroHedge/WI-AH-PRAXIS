# Audit prompt — Praxis LMS (WI-AH-PRAXIS)

You are auditing a small, live product. Read this whole brief before touching
anything, then produce findings first and changes second.

## What the project is

Praxis LMS is an English Olympiad practice trainer for a school (Letovo). It
serves three municipal-stage papers (grades 7–8, 9, 10–11) to 34 closed-beta
accounts at `https://wi-ah-praxis.vercel.app`. It is a **trainer, not a
proctored exam**: answer keys ship in the client bundle by design.

- Frontend: React 19 + TypeScript + Vite 8, React Router 7, plain CSS with
  custom-property design tokens. No UI framework, no CSS-in-JS, no SSR.
- Backend: no framework. A hand-rolled Node `http` server for local dev and a
  Vercel Function for production.
- Storage: Postgres (`pg`) in production, SQLite locally, in-memory for tests.
- Content: TypeScript modules under `src/content/` — papers, modules, resources.

## Read these first

| File | Why |
| --- | --- |
| `docs/README.md` | Index of the whole doc set |
| `docs/architecture.md` | How the pieces fit, import order, folder roles |
| `docs/frontend.md` | Routes, shell, paper view, state ownership |
| `docs/backend.md` | Sessions, hashing, throttling, validation |
| `docs/operations.md` | Deployment, Vercel routing, TLS, CSP, backups |
| `docs/design-system.md` | Tokens, glass, watermark, motion rules |
| `docs/content.md` | How a paper is authored |
| `docs/contributing.md` | Gates, conventions, **Known gaps** |

`docs/contributing.md` ends with a "Known gaps" table. Those are documented
trade-offs, not discoveries. Do not report one as a new bug; say whether it is
still true.

## Gates — run all of these, and leave them green

```bash
npx tsc -b
npm run lint
npm run build
npm run audit:papers
npm run test:serverless
npm run test:postgres
```

On Windows, rerun `node scripts/fix-lockfile-platforms.mjs` after any dependency
change, or the Linux build on Vercel cannot resolve the lockfile.

Never commit `server/data/`, `.env`, or `dist/` — all are gitignored.

## Areas to audit

Work through these, but follow the code rather than this list.

1. **Correctness of grading.** `src/lib/grading.ts`, `src/lib/taskSteps.ts`,
   `src/components/CheckPanel/`. Keys, partial credit, unanswered handling, and
   the grouping of questions that share a `task` id.
2. **Paper state and the clock.** `src/views/PaperView.tsx`,
   `src/lib/storage.ts`, `src/lib/usePaperTimer.ts`. Position/answers surviving
   navigation, pause, reload and background tabs.
3. **The two API implementations.** `server/index.js` (Node + SQLite) and
   `server/vercel/app.js` (Vercel + Postgres). They must expose identical paths
   and payloads; the client has exactly one `src/lib/api.ts`. Drift is a bug.
4. **Auth and sessions.** Cookie flags, CSRF header, throttling, password
   changes revoking other sessions, deletion, the committed hash seed.
5. **Vercel deployment traps** (see below — these have bitten before).
6. **Design-system compliance.** One rectangle, one colour; flat surfaces except
   the named glass exceptions; the watermark; both themes.
7. **Accessibility.** Focus order, focus-visible, `aria-*` correctness, keyboard
   reachability, contrast, the inert state of a checked run.
8. **Content integrity.** Language errors, internal inconsistencies, a task that
   references material it does not print, listening tasks whose stated length
   disagrees with the recording.
9. **Dead weight.** Unused exports, orphaned components, superseded stylesheets,
   empty directories.

## Traps that have already caused production bugs

Check these explicitly rather than assuming they are fine.

- **Vercel routing.** A `/api/:path*` catch-all matches only one segment, so
  nested routes go through a rewrite in `vercel.json` that passes `__p=:path*`,
  recovered by `pathnameOf()` in `api/index.js`. `__p` must only be honoured
  when `parsed.pathname === "/api/index"`. Also: `vercel.json`'s `functions` key
  must be `api/**/*.js`, and Vercel checks the filesystem *before* rewrites.
- **TLS.** `pg` merges the parsed connection URL over the options object and
  treats `sslmode=require` as `verify-full`. All TLS decisions must stay in
  `tlsOptionsFor()` in `server/vercel/kv.js`: strip SSL params from the URL and
  pass a single `ssl` value.
- **Store selection.** `PRAXIS_KV=memory` is explicit opt-in only — never a
  silent fallback, because a memory store silently loses password changes and
  progress on cold start. URL resolution order is `DATABASE_URL` →
  `DATABASE_POSTGRES_URL` → `DATABASE_POSTGRES_PRISMA_URL` →
  `DATABASE_POSTGRES_URL_NON_POOLING`, and only `postgres://` /
  `postgresql://` are accepted.
- **Health is a real probe.** `/api/health` runs `SELECT 1 FROM kv` and reports
  `storeError`; the raw driver message goes to Function logs only.
- **CSP is strict and bites in production only.** `script-src 'self'` means no
  inline script — the theme bootstrap is a *file* (`public/theme-boot.js`).
  `media-src 'self'` means listening audio must be shipped locally. Fonts are
  self-hosted; a Google Fonts `@import` is blocked silently.
- **Listening audio is build content.** Files live in
  `public/listening/<paper-id>/listening-1.mp3`; Vite copies `public/` into
  `dist/`, so every host serves them statically with range support.
  `audit:papers` fails when a named track is missing. There must be no second
  source of truth on the server.
- **Glass specificity.** `src/design/glass.css` writes the base rule as
  `:where(.glass)` (zero specificity) and hover only repoints a `--glass-fill`
  variable. A `.glass:hover { background: … }` rule previously outranked the
  opaque question card and turned it translucent whenever the cursor entered it.
  Light-mode `--glass` must be a translucent **white** veil, never a dark
  `--fg-rgb` tint — ink on a `#f5f4f7` page reads as "greyed out".
- **Paper ids.** Ids are year-and-grade (`municipal-2025-10-11`). The 10–11 paper
  keeps its old key in `legacyIds`; every progress/history read walks
  `paperStorageIds()` / `practiceStorageId()`. Never change an `id` without
  adding the old one.
- **`QuestionRenderer.css`** lives in `src/components/QuestionRenderer/` but is
  imported from `src/views/PaperView.tsx`. Importing it from a widget dropped it
  from the bundle and left every answer control unstyled.
- **Rounding.** Use `src/lib/plural.ts` for Russian counts; do not hand-roll
  plural forms.

## Product rules that are deliberate — do not "fix" them

- «Проверить» appears **only on the last task of the last section**. Checking is
  one-way. Clock expiry can still check from anywhere.
- No right/wrong UI before checking. Answers live in memory during a timed paper.
- Task text must not be copyable; the student's own answers must be.
- XP is awarded only when the needed action completes, via `awardRun()`;
  `announceXp()` is the only award announcer, and every award fires confetti.
- No gradients on rectangular modules. Glows and subtle liquid glass are allowed
  only on test headers, notifications, and the dashboard EduXP/focus panels.
- The beta ribbon (`closed beta test | (version name)`, Greek β) is visible on
  every screen, including login and the paper view.
- The login screen is deliberately silent.
- Password floor: 8 characters and at least one digit. Usernames must match
  `^[a-zA-Z0-9._-]{3,32}$`.
- Regular users must never see PDF-management UI.

## Recently shipped features to audit as part of this pass

These are built. For each, check the implementation against the intent and say
what is wrong or missing; "it works" is only a useful finding alongside the
specifics you verified.

1. **Paper keyboard shortcuts.** `1`–`9` answers an option on the *active row*;
   `←`/`→` moves between tasks. Must not fire while focus is in an `input`,
   `textarea`, `select`, contenteditable, or the PDF reader; must not fire during
   review (a checked run is read-only, answers are `inert`) or while paused; must
   not break the existing copy guard or the answer-activation sound.

   Two decisions worth auditing rather than assuming:

   - **Grouped tasks forced a cursor.** Every multiple-choice question in the
     content carries a `task` id, so *all* of them render as one grouped page
     (five stems on one audio track, ten TRUE/FALSE lines). "The current
     question" is therefore the lead row, which is the wrong target four times
     out of five. `src/lib/useActiveItem.ts` keeps an explicit cursor instead:
     the row last touched with the pointer, else the first unanswered row, and
     answering advances it. Check that the cursor cannot survive a section or
     task change and point at a row that is no longer rendered — question ids
     repeat across sections.
   - **`Enter` was deliberately not bound.** The paper's clock can expire and
     checking is one-way, so a stray `Enter` must never trigger a check. The
     only way to check is the «Проверить» button, which renders on the last task
     alone. If you think `Enter` should advance (and never check), say so as a
     proposal; do not add it while auditing.
2. **OS theme priority.** Theme is `system | light | dark`, defaulting to
   `system`; `public/theme-boot.js` resolves `prefers-color-scheme` **before**
   first paint, and `src/lib/theme.ts` listens for a change to the OS preference
   so a `system` choice repaints live. The two files must agree on the query
   string, or the page will flash the wrong theme for one frame. Only the choice
   is persisted — the *resolved* value goes to `data-theme`.
3. **Admin dashboard.** `/admin` lists every account with its progress, is
   reachable from the sidebar only for `role: "admin"`, and is refused by the
   server — not merely hidden — for everyone else. The payload is counts,
   timestamps and ladder counters; answers, password hashes and session tokens
   are never included. `RequireAdmin` is a redirect, not a security boundary;
   check that this is true of the API as well as the component.

## Output format

First, a findings list ordered by severity:

```
### [Blocker|High|Medium|Low]  <one-line title>
Where:  path/to/file.ts:LINE
What:   what is wrong, concretely
Why:    the observable consequence
Fix:    the smallest correct change
```

Then, only if asked to implement, make the change per finding. Keep one change
per commit, with an imperative subject and a body explaining the *why*. Run the
full gate list before claiming anything works.

## Rules of engagement

- Do not invent behaviour. If you cannot verify something (for example the live
  Vercel deployment is unreachable from your machine), say so plainly instead of
  guessing.
- Do not paste secrets, tokens, passwords or connection strings into findings,
  commits, or docs. `server/vercel/accounts.seed.json` holds scrypt hashes only —
  keep it that way.
- Do not widen scope silently. If a finding needs a product decision, list it as
  a question rather than picking for the user.
- Prefer deleting dead code over documenting it.
- Match the surrounding style: comments explain *why*, not *what*; no comment
  restates the line below it.
