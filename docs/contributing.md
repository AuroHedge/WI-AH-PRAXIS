# Contributing

## Checks

Run all three before committing:

```bash
npx tsc -b        # types (includes content modules)
npm run lint      # eslint
npm run build     # tsc -b && vite build
```

`npm run build` is the real gate — it typechecks and bundles.

Two more when the API is touched:

```bash
npm run test:serverless   # api/index.js, both serverless flows
npm run test:metrics      # server/metrics.js definitions
npm run test:rate-limit   # self-hosted flood guards and rate-limit primitives
```

`server/metrics.js` is shared by both API implementations, so a change there
moves the admin dashboard in the SQLite build and the Vercel deployment at once.
Pin the definitions in `scripts/test-metrics.mjs` rather than checking the
numbers by eye: the module is pure and every case in it is a definition, not an
implementation detail.

One more when the recommendation engine changes:

```bash
npm run test:recommend    # src/lib/recommend: ranking, dismissals, re-rank safety
```

And when the trajectory aggregation changes:

```bash
npm run test:trajectory   # src/lib/trajectory: series, day buckets, sections, streak
```

And when the models or the trainer change:

```bash
npm run test:ml           # src/lib/ml: learning, honesty, artefact loading, the gate
npm run train:models -- --from-db --dry-run   # measure the real data, write nothing
```

And when the database hardening changes:

```bash
npm run test:rls          # the guard that decides whether RLS is safe to enable
```

That script runs the TypeScript modules directly through Node's type stripping,
using `scripts/ts-resolve.mjs` to add the extensions the app's imports leave
out. If you add a dependency to the recommendation core, keep it free of React
and `localStorage` — `signal.ts` and `engine.ts` are meant to run in Node.

The same rule applies to `src/lib/ml/`: it is imported by the trainer, by the
tests and by the browser, so it must stay pure — no React, no DOM, no storage.
A model file is an artefact, not state; regenerate it deliberately and commit
it, never as part of a build.

The same rule applies to `src/lib/ml/`: it is imported by the trainer, by the
tests and by the browser, so it must stay pure — no React, no DOM, no storage.
A model file is an artefact, not state; regenerate it deliberately and commit
it, never as part of a build.

**The account roster.** `server/vercel/accounts.seed.json` is the source of
truth for the deployment; the local SQLite is a copy. If localhost shows fewer
accounts than the site, run:

```bash
npm run accounts:import -- --dry-run   # show what is missing or drifted
npm run accounts:import                # add and sync
```

It is add-only for *accounts* by design: it never deletes anyone and never
overwrites a password hash, because the local database holds real progress. It
does sync `role`, because a role is authority rather than a credential and the
seed owns it — a promotion that reached the site but not localhost is the local
half of the bug that once locked an admin out of the deployment. Do **not** run
`accounts:export` in that situation — the export writes the seed from the local
copy, and a partial local database would silently drop testers from the
deployed roster.

The deployed side has the same ownership rule inside `findUser()`: for a seeded
account, identity and role come from the seed, and only `passwordHash` (and
`deleted`) come from the override row. Do not "fix" a role by editing
`users/<key>` in Postgres — the lookup will ignore it, which is the point.

Lint is clean: `npm run lint` exits 0. Keep it that way. `userAnswer` in
`src/types/paper.ts` is genuinely polymorphic (string, number, boolean, array or
object depending on `type`), so it is typed as `unknown` and each renderer
narrows it — never widen it to `any`.

**Windows and the lockfile.** npm records native optional dependencies only for
the platform it runs on, so a lockfile written on Windows has no Linux binaries
and a Vercel/CI install breaks. After changing any dependency on Windows, run:

```bash
node scripts/fix-lockfile-platforms.mjs
```

and commit the result. The script restores every platform's optional bindings
(and their dependencies) from the pins already in the lock. Never add a
`@rolldown/binding-*` or `lightningcss-*` package to `package.json` — the
packages that need them already declare them as optional dependencies.

## Conventions

**TypeScript.** Strict mode. No `any` in new code — express the union instead.
Prefer `type` over `interface` in `src/types/`, matching the existing files.

**Comments.** The codebase explains *why*, not *what*. Comments that restate the
code get deleted; comments that record a decision (why the debounce has a
ceiling, why the login timing is equalised, why answers are not persisted) are
worth keeping. Match that register.

**Russian in the UI, English in the code.** Every user-facing string is Russian,
including API error messages. Identifiers, comments and documentation are
English.

**CSS.** One stylesheet per component/view, imported from the component. Scope
selectors under a root class. Take colours from tokens or
`rgba(var(--fg-rgb), α)` — never hard-code a grey, never add a gradient to a
rectangular module. See [design-system.md](design-system.md).

**Formatting.** No Prettier config is committed; match the surrounding file. The
existing style is 2 spaces, double quotes in TS, trailing commas where the
formatter put them.

## Adding a page

1. `src/views/Name.tsx` + `src/views/Name.css`, importing the stylesheet.
2. Use the shared scaffold: `<div className="app-page">` with
   `<header className="app-page-head">` and a `.panel-grid` body.
3. Register the route in `src/app/Router.tsx` inside the `RequireAuth` →
   `Layout` branch.
4. Add a sidebar entry in `src/layout/Sidebar/Sidebar.tsx` if it is a top-level
   destination.

## Adding a component

`src/components/Name/Name.tsx` + `Name.css`. Keep it presentational; state that
has to outlive the component belongs in `src/lib/`, not in the component.

## State and persistence

- Paper position/clock/bookmarks → `src/lib/storage.ts` only.
- Focus timer/checklist → `src/lib/focusStore.ts` only.
- Theme → `src/lib/theme.ts` only.
- Level counters → `src/lib/levelStore.ts` only.
- Checked attempts → `src/lib/attemptStore.ts` only.
- Interface preferences → `src/lib/prefs.ts` only.

Do not add another persistence mechanism. Every store follows the same pattern:
synchronous in-memory cache for reads, local mirror for reload safety, debounced
server write, `pagehide` flush, reset on logout. Copy that shape if you need a
new synced value, and add a `notes` slot rather than a new table.

## Git

The default branch is `main`, and it tracks `origin/main`. Keep commits scoped:
one change per commit, imperative subject line, body explaining the why when it
is not obvious. Build and typecheck before committing.

Do not commit `server/data/`, `.env`, or `dist/` — all are gitignored.

## Known gaps

These are real and documented so nobody rediscovers them as bugs:

| Gap | Detail |
| --- | --- |
| Listening audio | Content names tracks (`<audiofile municipal-2026-10-11/listening-1>`); the files ship in `public/listening/` and are served statically. A task whose recording is absent renders the "not added yet" card rather than a broken player. |
| Answer keys live in the bundle | Checking is client-side against `correctAnswer` / `correctHighlights`, so a determined student can read the key out of `dist/`. This is a trainer, not a proctored exam. |
| No cross-device answer draft | Answers are in memory until «Проверить», so a reload mid-paper returns with the clock but blank answers. |
| `src/exam/` | Six empty files (`bookmarks.ts`, `ExamContext.tsx`, `marking.ts`, `progress.ts`, `timer.ts`, `useExam.ts`) left over from an abandoned attempt layer. Safe to delete once nothing imports them — currently nothing does. |
| `PaperResults.tsx` / `PaperReview.tsx` / `PaperAttempt.tsx` | Old results screens, not routed. `CheckPanel` + `AnswerKey` replaced them. |
| Duplicate stylesheets | `src/styles/tokens.css`, `typography.css`, `utilities.css`, `animations.css` are superseded by `src/design/` and not imported by `main.tsx`. |
| Unused assets | `src/assets/hero.png`, `praxis dark site.svg`, `praxis dark small site.svg`, `praxis light site.svg`, `praxis light small site.svg` are not referenced. |
| Paper ids | Ids are year-and-grade (`municipal-2026-10-11`, `municipal-2025-9`). A year-only key (`municipal-2024`, `municipal-2026`) is always taken by another paper's `legacyIds`, so never introduce one. The 10–11 paper used to be `municipal-2024`; it keeps that key there, and every progress/history read walks `paperStorageIds()`. Never change an `id` without adding the old one there. |
| `QuestionRenderer.css` | Lives in `src/components/QuestionRenderer/` but is imported from `src/views/PaperView.tsx`. Importing it from a widget left it out of the bundle and every answer control rendered unstyled. |
| Route param name | `/paper/:paperId` was called `:attemptId` for historical reasons. The URL shape never changed, so renaming the param was internal only. |
| Answers and switching | Opening a section in practice and returning to the mock loses what you typed there. Position and clock survive. |
| Module PDFs and the database | The library is the folder `DATA_DIR/modules/` — it is not in SQL at all. A database backup alone does not back up the library. |
| No PDF text layer | The reader rasterises pages to canvas, so module PDFs cannot be searched, selected or copied. Fine for reading, not a document tool. |
| No CI | `build` and `lint` are local habits, not a pipeline. |
| Mock clock is relative | `timeLeft` is stored as remaining seconds rather than an absolute deadline, so a backgrounded tab loses the seconds it was asleep. The focus timer does better; the paper clock should follow it. |
| Admin dashboard reads the whole roster | `/api/admin/accounts` walks every account and fetches its level and login rows, capped at 500 and memoised for 60 s. Fine for a 34-account beta; not a query shape that survives growth. |

## Where to start

- **Content:** add a paper following [content.md](content.md). This needs no
  backend or design work and immediately exercises the whole rendering pipeline.
- **Resources:** the library is a plain array in `src/content/resources.ts` —
  no editor, no storage. Add or remove links there; see
  [content.md](content.md#adding-a-resource).
- **Audio:** drop recordings into `public/listening/<paper-id>/listening-1.mp3`
  and name them from content with `audioFile`. Vite copies `public/` into `dist/`,
  so no server or volume is involved; see [content.md](content.md#audio). Mind
  the CSP (`media-src 'self'`).
- **Fonts:** regenerate with `npm run fonts` after changing families or weights.
  Never reintroduce a Google Fonts `@import` — the production CSP blocks it
  silently. See [operations.md](operations.md#the-csp-is-strict-and-it-bites-in-production-only).
- **Cleanup:** delete `src/exam/`, the four superseded stylesheets and the unused
  assets listed above. Verify with `npx tsc -b`, `npm run lint` and
  `npm run build`.
- **Backend:** the API is small and self-contained; `server/index.js` is the whole
  surface. Read [backend.md](backend.md) first.
