# Frontend

React 19 + TypeScript, bundled by Vite. No SSR: the app is a single HTML shell
that mounts a router.

## Routes

All routes except `/login` sit behind `<RequireAuth>`, which renders a holding
screen while `AuthProvider.status === "loading"` and redirects to `/login` (with
`state.from`) when anonymous.

| Path                                | View        | Notes                                              |
| ----------------------------------- | ----------- | -------------------------------------------------- |
| `/login`                            | `Login`     | credentials + live site counters                   |
| `/dashboard`                        | `Dashboard` | paper progress, focus widget, per-section progress |
| `/modules`                          | `Modules`   | stub                                               |
| `/papers`                           | `Papers`    | full variant + section practice grid               |
| `/paper/:attemptId`                 | `PaperView` | timed mock for the whole paper                     |
| `/practice/:paperId/:sectionId`     | `PaperView` | one section, timer disabled                        |
| `/resources`                        | `Resources` | curated link library, group + kind filter          |
| `/focus`                            | `Focus`     | full-page focus timer and checklist                |
| `/settings`                         | `Settings`  | appearance, reading size, sounds, password, account |
| `*`                                 | `NotFound`  |                                                    |

`/` redirects to `/dashboard`. `PaperRoute` remounts `PaperView` whenever
`paperId/sectionId` changes, so switching section starts from that section's own
saved state instead of inheriting the previous one.

Note: the route segment is called `attemptId` for historical reasons; it receives
the **paper id** (`/paper/municipal-2024`). In `PaperView` the presence of
`sectionId` is what distinguishes practice from a mock — not the route name.

## Shell

`Layout` composes:

```
.app-shell
  <Sidebar />                 fixed navigation rail, collapsible
  <main class="app-main">     <Outlet />
  <NotificationCenter />      toasts, bottom-right, z-index 400
```

`Layout` also calls `useFocusTitle()`, which writes the running focus countdown
into `document.title`. There is **no floating dock**: the timer surfaces in the
browser tab (and therefore the OS taskbar) and nowhere in the page, so the
bottom-right corner belongs to the toast stack alone. The full focus panel is a
sidebar link.

`App.tsx` is a one-line wrapper around `Layout` and is kept only so the entry
point has a conventional name.

## Auth

- `src/auth/AuthContext.tsx` — provider; owns `status`, `user`, `error` and the
  `login` / `register` / `logout` actions.
- `src/auth/context.ts` — the context object and types, split out so the
  provider file only exports a component (keeps React Fast Refresh happy).
- `src/auth/RequireAuth.tsx` — the route guard.

Both `login` and `register` reset the progress and focus caches *before*
hydrating the new account, so one user's local mirror never leaks into another's
session.

## The paper rendering pipeline

This is the most involved part of the app.

```
Paper (content)
  └─ sections[]
       └─ questions[]  ──buildSteps()──▶  steps[]
                                            ├─ questions[]   (1..n)
                                            ├─ lead          (title source)
                                            ├─ rangeLabel    ("1", "2.7")
                                            └─ startIndex/endIndex
```

**Steps.** `src/lib/taskSteps.ts`. A "step" is one page. Most questions are their
own step; consecutive questions sharing a `task` id collapse into one step so a
numbered exam task with ten TRUE/FALSE rows is answered on one page. Grouped
steps get `rangeLabel` equal to the task number ("1"), single questions keep
their own id ("2.7").

**Rendering.** `src/components/QuestionRenderer/QuestionRenderer.tsx` dispatches
on `question.type`: `mcq`, `short`, `long`, `truefalse`, `error-highlight`,
`none`. Grouped steps go through `TaskGroup.tsx`, which recognises specific task
shapes (line correction, sentence transformation, word formation) and renders a
purpose-built table for each. `QuestionPrompt.tsx` renders the shared prompt
markup.

**Prompt parsing.** `src/lib/taskParse.ts` turns the prompt convention into
structured rows. It is intentionally tolerant: it matches numbered lines rather
than positions, because prompts repeat the passage above each item and the last
item's prompt contains the whole text. See [content.md](content.md) for the
markup it expects.

**Answered state.** `src/lib/questionState.ts` defines what counts as an answer
per type — a `long` answer needs more than five characters, an `error-highlight`
needs at least one highlight, and so on. Both the dashboard counters and the
navigator dots use it.

**Bookmarks.** Keys are `` `${sectionIndex}-${step.key}` `` and live in
`PaperProgress.bookmarks` on the server. In the navigator a bookmark renders as
an amber corner flag, not a dot, so it cannot be confused with the answered
state; in the question header it is a labelled chip ("В закладки" / "В
закладках") that turns solid amber when set.

**Clock.** `PaperView` keeps `timeLeft` in seconds and saves it with the
progress row. A ten-minute warning and a time-up notification fire once each
(`warningShown`, `timeUpShown` refs). Practice runs have no clock at all
(`timer--off` chip).

## Focus timer

The countdown is a module-level store (`lib/focusStore.ts`) driven by a
wall-clock deadline, so it keeps running while the user navigates away from
`/focus`.

`useFocusTitle()` in `src/lib/useFocusTitle.ts` is the only place it surfaces
outside `/focus`. It writes into `document.title`:

| State                    | Title                  |
| ------------------------ | ---------------------- |
| running                  | `24:31 · фокус`        |
| paused part-way          | `24:31 · фокус (пауза)`|
| untouched or finished    | the base app title     |

The base title is captured **once at module import**, before any timer code can
overwrite it — reading it back later would capture an already-prefixed value and
the prefix would stack up. The browser tab title is also what the OS taskbar
shows, which is why the floating dock was removed: it kept a duplicate clock on
screen and collided with the toast stack.

## Stores

There is no Redux/Zustand. Two module-level stores plus context:

| Store               | Mechanism                        | Persistence                             |
| ------------------- | -------------------------------- | --------------------------------------- |
| `lib/theme.ts`      | `useSyncExternalStore`           | `localStorage["praxis-theme"]`          |
| `lib/prefs.ts`      | `useSyncExternalStore`           | `localStorage["praxis-reading"]`, `praxis-ui-sound`, `praxis-timer-sound`, `praxis-warn-10` |
| `lib/focusStore.ts` | `useSyncExternalStore` + ticker  | `localStorage["praxis-focus-v2"]` + `notes/focus` |
| `lib/levels.ts`     | pure functions, no state         | none — derived from progress + focus counters       |
| `lib/storage.ts`    | synchronous cache + debounce     | `localStorage` mirror + `progress` table |
| `auth/AuthContext`  | React context                    | server session cookie                   |

The stores live outside React deliberately: the focus timer must keep running
while the user navigates away from `/focus`, and `useFocusTitle` reads the same
snapshot.

## Notifications

`NotificationCenter` listens for a `notify` `CustomEvent` on `window`:

```ts
notify({ title, description?, type, duration? });
```

`notify()` from `src/lib/notify.ts` is the only dispatcher — never build the
`CustomEvent` inline.

**All copy lives in `src/content/notifications.ts`.** No call site carries a
string of its own, so editing wording is a one-file job:

| Export                 | Entry                | When |
| ---------------------- | -------------------- | ---- |
| `TIMER_NOTIFICATIONS`  | `tenMinutesLeft`     | 10 min left on the mock, if «Напоминание за 10 минут» is on |
|                        | `timeUp`             | the mock clock reaches zero |
| `FOCUS_NOTIFICATIONS`  | `sessionFinished(m)` | plain focus session ran out |
|                        | `workFinished(m, long)` | Pomodoro work round ran out; `long` picks the long-break copy |
|                        | `breakFinished`      | Pomodoro break ran out |
| `ACCOUNT_NOTIFICATIONS`| `passwordChanged`    | password changed from Settings |

`type` drives the icon and accent: `success` (green tick), `warning` (amber
triangle), `danger` (red cross), `info` (neutral). Omit `duration` for the 5 s
default. Entries that interpolate runtime values are functions; the rest are
plain objects so the whole catalogue reads at a glance.

Toasts sit in the **bottom-right** and stack upward (`flex-direction: column`,
so the newest lands closest to the corner). Nothing else occupies that corner —
see [Focus timer](#focus-timer).

## Copy protection

`PaperView` calls `useCopyGuard()` (`src/lib/useCopyGuard.ts`). It cancels
`copy`, `cut`, `dragstart` and `contextmenu` anywhere inside `.paper-view`, and
`PaperView.css` sets `user-select: none` on the task card, navigator and header.

Inputs, textareas and contenteditable elements are excluded in both layers — a
student must be able to select and edit their own answer.

This is a deterrent, not security: prompt text is still in the DOM and in the
bundle. It stops select-all → paste into a chatbot, which is the realistic
threat.

## Design layer

CSS is imported once in `src/main.tsx` in a fixed order:

1. `design/tokens.css` — palettes, radius, motion, semantic colours
2. `design/typography.css` — font tokens and role classes
3. `design/glass.css` — the `.glass` utility
4. `design/stroke.css` — the `.stroke-count` countdown-outline utility
5. `design/motion.css` — shared easing/keyframes
6. `styles/globals.css` — reset and base elements
7. `styles/page.css` — page scaffold, panel grid, bars, metrics

Component and view stylesheets are imported by their own modules. See
[design-system.md](design-system.md).

Two legacy stylesheets (`src/styles/tokens.css`, `src/styles/typography.css`,
`src/styles/utilities.css`, `src/styles/animations.css`) are not imported by
`main.tsx` and are superseded by `src/design/`. They are safe to delete; see
[contributing.md](contributing.md#known-gaps).

## Sounds

Two distinct systems, both gated by a preference in Settings:

- **UI feedback** — five `.ogg` files in `src/assets/sfx/` (answer select,
  question switch, bookmark, review, save) played through `<audio>` refs. All
  call sites go through `playCue()` in `src/lib/uiSound.ts`, which returns early
  when `"Звуки интерфейса"` is off and swallows a blocked `play()`.
  Answer controls are the one nuanced case: the cue fires when a field or option
  is *activated* (pointer down / focus / click) via the `.answer-surface`
  capture handler in `PaperView`, never on every keystroke. Focus and pointer
  both report, so the handler dedupes within 150 ms.
- **Timer cues** — synthesised with WebAudio in `src/lib/timerSound.ts` (rising
  pair on start, falling note on pause, three-note chime on finish). No asset to
  decode, no extra request. Gated by `"Звуки таймера"`; the flag is read from
  `lib/prefs.ts` on every cue, so a toggle takes effect without a reload.

Autoplay restrictions are swallowed: a blocked `AudioContext.resume()` must
never break the timer.

## Preferences

`src/lib/prefs.ts` is the single source for interface preferences. Like the
theme store it is a module-level `useSyncExternalStore` value mirrored to
`localStorage`, and it writes `data-reading` onto `<html>` so CSS can react
without JavaScript.

| Key              | Type                 | Effect |
| ---------------- | -------------------- | ------ |
| `readingSize`    | `"normal" \| "large"` | `data-reading="large"` bumps prompt, passage and answer text in `PaperView.css` |
| `uiSounds`       | `boolean`            | gates `playCue()` |
| `timerSounds`    | `boolean`            | gates the WebAudio cues |
| `warnBeforeEnd`  | `boolean`            | suppresses the "10 minutes left" toast in `PaperView` |

These are **device** preferences and deliberately do not sync to the account —
the same student may want big text on a laptop and no sounds on a shared
machine. `public/theme-boot.js` reads `praxis-reading` alongside `praxis-theme`
so a reload does not flash the wrong size.
