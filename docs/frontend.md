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
    <SidebarTimer />          the focus countdown, bottom of the rail
  <main class="app-main">     <Outlet />
  <NotificationCenter />      toasts, bottom-right, z-index 400
```

The focus countdown lives in the **sidebar rail**, not in a floating dock and
not in the browser tab. It is the only place the timer surfaces outside
`/focus`, so there is one timer in one predictable place; the bottom-right
corner belongs to the toast stack alone. The clock itself links to `/focus`,
and its transport button starts and pauses without leaving the page. Collapsed,
the rail stacks the digits above the button and drops the label and bar.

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

`SidebarTimer` (`src/layout/Sidebar/SidebarTimer.tsx`) is the only place it
surfaces outside `/focus`. It sits at the bottom of the navigation rail, above
the account row:

| State                    | Rail shows                          |
| ------------------------ | ----------------------------------- |
| running                  | amber digits, phase label, play head |
| paused part-way          | dimmed digits, play button          |
| untouched or finished    | neutral digits, play button         |

The digits link to `/focus`; the transport button starts and pauses in place.
Collapsed (72 px, or ≤1100 px), the rail hides the label and total, stacks the
digits under the button and keeps the progress bar.

The clock was previously mirrored into `document.title`. That was removed: a
tab title is a poor timer — it is invisible while the app is focused, it
duplicates the clock, and it collides with the browser's own tab affordances.
One timer, one place. There is still **no floating dock**, so the bottom-right
corner belongs to the toast stack alone.

Last-minute states match the `/focus` clock: `.is-low` (≤60 s) turns the
digits red, `.is-critical` (≤30 s) pulses them, with a reduced-motion fallback.

## Stores

There is no Redux/Zustand. Three module-level stores plus context:

| Store               | Mechanism                        | Persistence                             |
| ------------------- | -------------------------------- | --------------------------------------- |
| `lib/theme.ts`      | `useSyncExternalStore`           | `localStorage["praxis-theme"]`          |
| `lib/prefs.ts`      | `useSyncExternalStore`           | `localStorage["praxis-reading"]`, `praxis-ui-sound`, `praxis-timer-sound`, `praxis-warn-10` |
| `lib/focusStore.ts` | `useSyncExternalStore` + ticker  | `localStorage["praxis-focus-v2"]` + `notes/focus` |
| `lib/levelStore.ts` | `useSyncExternalStore`           | `localStorage["praxis-level-v1"]` + `notes/level` |
| `lib/levels.ts`     | pure functions, no state         | none — XP maths and the ladder only      |
| `lib/storage.ts`    | synchronous cache + debounce     | `localStorage` mirror + `progress` table |
| `auth/AuthContext`  | React context                    | server session cookie                   |

The stores live outside React deliberately: the focus timer must keep running
while the user navigates away from `/focus`, and `SidebarTimer` reads the same
snapshot.

## Levels

The ladder is lifetime and unbounded: `xpForLevel(n)` is a formula, not a table,
so there is always a next rung. Titles come from `titleFor()` — eight named
tiers, then the top tier is numbered («Наставник II», «Наставник III» …).

XP is a **mixed coefficient** (`XP_WEIGHTS` in `lib/levels.ts`), not a click
counter:

| Source             | XP each | Why |
| ------------------ | ------- | --- |
| Correct answer     | 30      | Accuracy is the point of the trainer |
| Answer (any)       | 6       | Practice that goes wrong still counts |
| Focus minute       | 1       | A trickle; five hours at the timer must not outrank one run through the paper |

Calibration against the 74 tasks that exist today: a flawless run lands at
level 6 «Эксперт», a realistic run at level 5, answering everything wrong at
level 2.

Awards happen through `lib/levelStore.ts` only:

- `awardAnswers(graded)` — committed answers. Deduped **per run** via an
  in-memory set, so toggling one option back and forth earns once. A reload is
  a new run, so re-practising legitimately counts again.
- `awardFocusMinutes(minutes)` — completed **work** sessions only. Pomodoro
  breaks are not study time.

Correctness is checked by `lib/grading.ts` against the key that already ships in
the content (`correctAnswer` / `correctHighlights`); the 74-task paper has 73
keys, the Writing task has none and is effort-only. **Nothing is shown back to
the student** — a level that rose visibly on a correct click would be an answer
key. Text answers are graded on blur rather than per keystroke, otherwise typing
`something` would pass through `so` and mark a `so` key solved. Letter-choice
tasks are `short` questions drawn as radios, so `isTextEntry()` routes them back
to the click path — a radio never blurs.

Counters are three numbers plus a key list: `answered`, `solved`, `focusMinutes`.
Answers themselves stay in memory. `solved` is a set of mastered task keys, so
the accuracy bonus is lifetime-once per task; `answered` is unbounded, which is
what makes the ladder a lifetime one. The note payload is capped at 1000 solved
keys (~25 KB, against the server's 32 KB slot) — far above today's content.

The level surfaces in two places and nowhere else: `LevelBadge` in the dashboard
header, and a name effect on the sidebar account row. `levelTier()` maps a level
to one of five bands; the username shifts colour and gains a halo at the top
band, and the rung is a small mono chip. The `data-theme` override keeps the
light-mode halo tight rather than smudged, matching the token rationale.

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

### Quiet mode

`src/lib/quiet.ts` is a runtime flag, not a preference. `PaperView` sets it for
the lifetime of a **timed** paper (`isPractice` exempt), and both `notify()` and
the timer cues (`lib/timerSound.ts`) drop everything while it is on. A Pomodoro
left running in another tab must not announce a break over a mock. The paper's
own messages — the 10-minute warning and time-up — pass `force: true` to opt
back in.

`finish()` in `focusStore` also carries a re-entrancy guard: a backgrounded
ticker can wake after the deadline was already handled, and without the flag the
same session produced two toasts and two finish cues.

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
  capture handler in `PaperView`, never on every keystroke. One physical click
  reports three times, so the handler dedupes **per control element**, not by a
  time window: a slow tap or a touch pointer can spread pointerdown → focus →
  click far enough apart to slip past a 150 ms window, which is what produced a
  double cue. Keying on the element swallows the follow-ups while clicking a
  different option immediately after still clicks.
- **Timer cues** — synthesised with WebAudio in `src/lib/timerSound.ts` (rising
  pair on start, falling note on pause, three-note chime on finish). No asset to
  decode, no extra request. Gated by `"Звуки таймера"`; the flag is read from
  `lib/prefs.ts` on every cue, so a toggle takes effect without a reload, and
  silenced entirely by quiet mode (see [Quiet mode](#quiet-mode)).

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
