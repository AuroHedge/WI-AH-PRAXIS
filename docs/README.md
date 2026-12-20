# Praxis — LMS documentation

Praxis is a self-hosted training environment for the ВсОШ English olympiad. It
serves past papers as exam-accurate mocks and as untimed section practice, and
keeps a per-account position, clock, bookmarks and a focus timer.

This directory is the reference for the whole system: how it is built, how the
data model works, how to add a paper, and how to run it.

## Read in this order

| Document                            | What it covers                                                    |
| ----------------------------------- | ----------------------------------------------------------------- |
| [architecture.md](architecture.md)  | Runtime shape, request flow, directory map, design decisions      |
| [frontend.md](frontend.md)          | Routing, auth gate, state stores, the paper rendering pipeline    |
| [backend.md](backend.md)            | HTTP API reference, SQLite schema, security model, throttling      |
| [content.md](content.md)            | Paper/question data model and the prompt markup conventions       |
| [design-system.md](design-system.md)| Colour tokens, typography, surfaces, theme switching               |
| [recommendations.md](recommendations.md) | The recommendation engine, the model seam, feedback   |
| [polls.md](polls.md)                | Authored surveys: question types, storage, aggregation             |
| [ml.md](ml.md)                      | The three models, the trainer, the quality gate                    |
| [operations.md](operations.md)      | Environment variables, deployment, backups, troubleshooting       |
| [contributing.md](contributing.md)  | Checks, conventions, known gaps and where to start                |

## In one paragraph

The frontend is React 19 + TypeScript + Vite. The backend is a single Node 22
process with `node:sqlite`, serving both `/api/*` and — in production — the built
SPA from `dist/`. There is no separate database server and no external service:
the whole state is one SQLite file on a mounted volume. Papers are typed
TypeScript modules compiled into the bundle, so content changes ship with a
deploy, and answers never leave the browser tab.

The one exception is a deployment with no disk at all: `server/vercel/` reruns
the same routes inside a Vercel Function with Postgres as the store, selected by
`DATABASE_URL`. The self-hosted shape above remains the default and the only one
that carries the folder libraries.

## Requirements

- Node.js ≥ 22.5 — `node:sqlite` is only available from that version. Node 22
  prints an `ExperimentalWarning` for SQLite; it is expected.
- npm.

## Quick start

```bash
npm install
npm run dev:all          # Vite on :5173, API on :8787
```

Open <http://localhost:5173>. Register an account; the app has no seeded users.

```bash
npm run build            # tsc -b && vite build
npm start                # single process: API + dist/
```

On Windows, `dev:all` breaks if the Node path contains spaces. Run the two
halves in separate terminals instead:

```bash
npm run dev:api          # API  on 127.0.0.1:8787
npm run dev              # Vite on localhost:5173
```

## Status

Working: authentication, timed mocks, untimed section practice, server-side
progress sync (position, clock, bookmarks, answered counters), focus timer with
checklist, Praxis EduXP ladder with per-run checking and attempt history,
a trajectory screen (`/progress`) charting accuracy per attempt, 14-day activity
and per-section accuracy, evidence-based recommendations with a feedback loop
and an optional model seam, curated resource library, notifications with
confetti, themes, timer sound cues, and a custom listening player fed from audio
committed in `public/listening/`.

Each paper ships one recording that covers its whole listening segment, and both
Task 1 and Task 2 are answered from it, so no task shows the «файл не добавлен»
card. The shared player element keeps playing across tasks, so task switches
never restart the recording. Answers are deliberately in-memory until the run is
checked; after checking the keys are revealed and only the summary and the
attempt history persist. See [contributing.md](contributing.md#known-gaps).
