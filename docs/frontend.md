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
| `/dashboard`                        | `Dashboard` | paper progress, per-section progress |
| `/progress`                         | `Progress`  | trajectory: accuracy per attempt, 14-day activity, per-section accuracy |
| `/modules`                          | `Modules`   | PDF library, read-only; committed catalogue + disk folder |
| `/papers`                           | `Papers`    | full variants + per-section practice tiles for one variant (switcher) |
| `/paper/:paperId`                   | `PaperView` | timed mock for the whole paper                     |
| `/practice/:paperId/:sectionId`     | `PaperView` | one section, timer disabled                        |
| `/review/:attemptId`                | `PaperReview` | re-read a finished run: given vs key, per section |
| `/resources`                        | `Resources` | curated link library, pinned channel above group + kind filter |
| `/focus`                            | `Focus`     | full-page focus timer and checklist                |
| `/settings`                         | `Settings`  | appearance, reading size, sounds, password, account |
| `/admin`                            | `Admin`     | beta roster: every account's progress; admins only |
| `*`                                 | `NotFound`  |                                                    |

`/` redirects to `/dashboard`. `PaperRoute` remounts `PaperView` whenever
`paperId/sectionId` changes, so switching section starts from that section's own
saved state instead of inheriting the previous one.

`/admin` is nested under `<RequireAdmin>`, which redirects to `/dashboard` when
`user.role !== "admin"`. That guard is cosmetic: the server refuses
`/api/admin/accounts` with `403` regardless, and the route is never the thing
protecting the data.

Note: `/paper/:paperId` is the timed mock; the presence of `sectionId` in
`/practice/:paperId/:sectionId` is what distinguishes practice from a mock.

## Shell

`Layout` composes:

```
.app-shell
  <BetaRibbon />              fixed green strip, z-index 500, every page
  <Sidebar />                 navigation: rail ≥721px, top bar + drawer ≤720px
    <SidebarTimer />          the focus countdown, bottom of the rail
  <main class="app-main">     <Outlet />
  <NotificationCenter />      toasts, bottom-right, z-index 400
  <LevelUpOverlay />          level-up celebration, z-index 460
```

`BetaRibbon` sits outside the authenticated subtree as well — `Login` renders it
too — so the build label is present on *every* screen, including the paper view.
It is `position: fixed` and the shell pads itself by `--ribbon-h`; sticky
surfaces offset by the same token (see
[design-system.md](design-system.md#beta-ribbon)).

**Navigation on a phone (≤720px).** Below 720px the sidebar leaves the shell
flow and becomes an off-canvas drawer; a sticky `.mobile-bar` (54px, full
Praxis wordmark + a menu button) takes its place at the top of every
authenticated page. Both the bar's wordmark and the drawer's logo area links to
`/dashboard` (closing the drawer), and the bar's logo link has a 40px hit area.
`.app-shell` is `flex-wrap: wrap` with `align-content: flex-start`, so the bar
occupies its own row and `main` sits under it rather than beside it. The drawer
opens over `.sidebar-scrim`, moves focus to its close button, locks body scroll,
and closes on the scrim, Escape or the close button (focus returns to the menu
button). Its height is `calc(100dvh − var(--ribbon-h))`, so it fits between the
ribbon and the bottom of the viewport and only `.sidebar-nav` scrolls inside it;
on screens ≤520px tall the whole drawer scrolls as one column. 721–1100px keeps
the 76px icon rail; ≥1101px keeps the 260px collapsible rail. Z-index order
lives in [design-system.md](design-system.md#layout).

The focus countdown lives in the **sidebar rail**, not in a floating dock and
not in the browser tab. It is the only place the timer surfaces outside
`/focus`, so there is one timer in one predictable place; the bottom-right
corner belongs to the toast stack alone. The clock itself links to `/focus`,
and its transport button starts and pauses without leaving the page. Collapsed,
the rail stacks the digits above the button and drops the label and bar.

The head row shows **which timer is running**, not only the phase: a Pomodoro
round and a plain session both read as "focus", so the chip says `помодоро` or
`сессия`. The full word only fits the 260px rail; at ≤1100px and in collapsed
mode the chip swaps to a short form (`пом` / `сес`) rendered as a second,
CSS-toggled span — no text is duplicated in the DOM's accessible name, which
comes from the chip's `aria-label`.

The PDF reader shows the same clock in its own toolbar. The reader is a
full-viewport overlay (`z-index: 200`, above the rail's 30), so the sidebar's
timer is physically covered while a file is open — and reading is one of the
things the timer exists for. The toolbar copy is digits, a transport button and
the mode word, amber while running, red in the last minute, pulsing in the last
30 seconds, and it drops the mode word below 760px.

`App.tsx` is a one-line wrapper around `Layout` and is kept only so the entry
point has a conventional name.

`AnalyticsGate` is mounted in `Router`, not in `Layout`, because `/login` sits
outside the shell and should still be measured. It renders `<Analytics />` only
when the build came from Vercel (`__VERCEL__`, injected by `vite.config.ts`);
self-hosted builds skip it so the app never requests a script that only Vercel's
edge serves.

## Auth

- `src/auth/AuthContext.tsx` — provider; owns `status`, `user`, `error` and the
  `login` / `register` / `logout` actions.
- `src/auth/context.ts` — the context object and types, split out so the
  provider file only exports a component (keeps React Fast Refresh happy).
- `src/auth/RequireAuth.tsx` — the route guard.

Both `login` and `register` reset the progress and focus caches *before*
hydrating the new account, so one user's local mirror never leaks into another's
session.

The signed-out side panel carries the credits, and they are two different
relationships, so they get two rows: `проект` with the OPRI wordmark, then
`при поддержке` with the Letovo school lockup. Each lockup is the link itself —
there is no separate text link beside either logo. The OPRI mark opens the
project's Telegram channel (<https://t.me/opri_start>, `OPRI_CHANNEL`);
the `aria-label` names the channel, so the link has a spoken description even
though the visible content is only the image. It is rendered at 19px high
(`.login-partner-link img`). The Letovo mark is a wide lockup that already
contains the school's name, so it is rendered at 38px high instead; the assets
are `src/assets/letovo-light.png` and `letovo-dark.png`, chosen by the active
theme.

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
on `question.type`: `mcq`, `multi`, `short`, `long`, `truefalse`,
`error-highlight`, `none`. Grouped steps go through `TaskGroup.tsx`, which
recognises the task shapes (line correction, sentence transformation, word
formation, table, matching, cloze-with-options) and renders a purpose-built
layout for each. In the matching layout (`MatchTask`), each row's A–N picker
(`.match-letter`) is a 34px square on desktop and 32px at ≤700px with 14.5–15px
letters and a 2px accent focus-visible ring, so the letter row is a real touch
target rather than a micro-chip; the row's left gutter narrows on phones to
keep the grid readable. `QuestionPrompt.tsx` renders the shared prompt markup, and
`TaskContext.tsx` prints a grouped task's `context` (passage, bank, word box)
once above the items.

An `<audiofile>` block is rendered by `components/ListeningPlayer/` — a custom
transport around an `<audio>` element owned by `lib/listeningPlayer.ts`, not
`<audio controls>`, because the native chrome varies by engine, exposes a
download affordance an exam should not have, and cannot be themed. It is
range-capable, so seeking does not restart the download. A block with no track,
or with a track the host does not have, renders a calm «файл не добавлен» card
rather than a dead control.

**One recording per paper.** Every listening task in a paper points at the same
track, and each task is a separate step in `PaperView` (`<div key={stepKey}>`).
When the audio element lived inside the player card, changing step remounted the
card and destroyed the element, so Task 1 → Task 2 stopped playback. The element
now lives in the module-level `listeningPlayer` store keyed by track URL; the
card is just a view that attaches on mount and releases on unmount. A release is
deferred by one macrotask, so the old card's cleanup and the next card's attach
in the same React pass never pause the element — but stepping to a page with no
player (the intro, a reading task) lets the deferred pause land. `stopListening()`
is called when `PaperView` unmounts or the run is checked, so the next paper
starts from the top. `PaperReview` renders the same card and follows the same
store.

`QuestionRenderer.css` holds the widget styles. It is imported from
`src/views/PaperView.tsx` — the exam page is the only place an answer surface is
rendered, and `PaperView.css` refines the widgets afterwards. Do not move that
import into `QuestionRenderer.tsx`: the file is not reachable from the entry
graph on its own, and an orphaned stylesheet means every widget renders
unstyled.

**Prompt parsing.** `src/lib/taskParse.ts` turns the prompt convention into
structured rows. It is intentionally tolerant: it matches numbered lines rather
than positions, because prompts repeat the passage above each item and the last
item's prompt contains the whole text. See [content.md](content.md) for the
markup it expects.

**Answered state.** `src/lib/questionState.ts` defines what counts as an answer
per type — a `long` answer needs more than five characters, an `error-highlight`
needs at least one highlight, and so on. Both the dashboard counters and the
navigator dots use it.

**Navigator.** Two modes, and the difference matters.

*Before a check* the rail is a progress display only: `is-empty` is neutral,
`is-partial` is a slightly brighter fill, `is-done` is a quiet accent tint. No
red, no green, no amber — a colour verdict during a timed paper would leak the
answer key. A step whose questions are all `type: "none"` (the Writing task)
cannot be answered, so it stays neutral like an empty one.

*After a check* the run is finished and the keys are already on screen, so the
rail becomes a verdict: green `is-correct` (every graded item in the step is
right), amber `is-half`, red `is-wrong` (none are). `PaperView` reads those
straight from `attemptStore` — it does not re-grade — and the verdict classes are
only ever applied when `useReview()` returns an attempt.

The current step is a filled purple dot in progress mode; once verdicts exist it
keeps its verdict fill and takes the accent as a **ring**, so "where you are"
never erases "how it went". Bookmarks are an amber corner flag in every mode.
The legend swaps with the mode: пусто / отвечено before, верно / частично /
неверно after, plus текущий / закладка in both.

**Bookmarks.** Keys are `` `${sectionIndex}-${step.key}` `` and live in
`PaperProgress.bookmarks` on the server. In the navigator a bookmark renders as
an amber corner flag, not a dot, so it cannot be confused with the answered
state; in the question header it is an icon-only button that turns solid amber
when set.

**Clock.** `PaperView` keeps `timeLeft` in seconds and saves it with the
progress row. A ten-minute warning and a time-up notification fire once each
(`warningShown`, `timeUpShown` refs). Practice runs have no clock at all
(`timer--off` chip). A restored clock of exactly `0` is *not* treated as a live
paper: it is a finished run, so the check runs instead of the countdown.

**Checking is a one-way door.** «Проверить» appears only on the final page of
the run (`isLastStep`: last task of the last section) — it is not in the control
bar while the paper is still ahead, because one misclick next to «Дальше» would
end the attempt and open the keys. The clock path can still check early when
time runs out. On that last page «Дальше» gives way to the amber «Проверить», so
there is exactly one forward action, and it grades the whole run at once:
`gradeSection()` per section, `awardRun(runId, graded)` pays the XP,
`recordAttempt()` writes the history row, `setReview({ attemptId })` flips the
view. From then on the answer surface is `inert`, the keys are visible under
each task, and the only way forward is «Ещё раз» — `restartRun()`, which resets
the paper **in place** with a fresh `runId`, `startedAt`, clock, bookmarks and
answers. There is no "continue anyway": once the keys are on screen the run is
no longer an exam.

An **empty run is not an attempt**. If nothing was answered, `checkRun()` stores
nothing and pays nothing; the manual button stays disabled on that last page,
and the clock path bails out the same way.

### No answering shortcuts

The paper has **no keyboard answering**. Digits, arrows and space belong to the
browser and to the student's own habits, and a stray `1` silently writing "A"
into an exam run is a data loss the student cannot undo — checking is one-way.
Every answer is a click or a typed value, and the only key that would grade a run
is not bound at all.

`Enter` is deliberately **not** bound, for the same reason: the clock can expire,
so a stray `Enter` must never be able to check a run. The only way to check is the
«Проверить» button, which renders on the last task only.

### Result strip

`CheckPanel` (`components/CheckPanel`) is the whole-run summary, and it is
**pinned above the test header**, not below each task. Scores belong with the
paper header, where the student already looks for section and time.

`paper-top` wraps `CheckPanel` and `.paper-header-bar` in one `position: sticky;
top: 0` glass sheet, so the score stays on screen while the student walks the
keys. At ≤720px the checked sheet gets `is-review` and stops sticking — the
compact result strip plus the header would otherwise fill most of a phone
screen — while the plain test header keeps its sticky offset under the mobile
bar. On narrow screens the panel also tightens: 24px percent, 5px gaps, smaller
CTAs and facts. The strip itself is two lines: percent + fraction + EduXP award
+ actions, then a muted facts line (scope, answered/total, mistakes, time,
attempt number).
It is a summary, not a report — the `AnswerKey` under each task carries the
per-question detail, and a second mistakes table would be the same data twice.

"Wrong" and "skipped" are counted apart. Unanswered questions grade as wrong on
purpose — a half-blank paper is not a good paper — but they are not mistakes, and
a mostly empty run reporting "11 ошибочных" after one item is answered reads as a
bug rather than a verdict. `mistakes = wrong − skipped`, where `skipped` is
the wrong rows whose stored `given` is the em dash (`EMPTY_ANSWER`); it is not
`graded − answered`, because `answered` also counts the ungraded Writing task.

A **checked practice section is a step, not a dead end**. When the run is
`/practice/:paperId/:sectionId` and the paper has a following section, the strip
adds a `продолжить раздел` row under its facts, linking straight to the next
section's practice slot. A timed mock has no next-section row — its forward
action after checking is «К заданиям», and the whole paper was one run.

Because of that chain, `/papers` shows the section tiles for **one variant at a
time**: a row of segmented buttons switches which paper the four `PracticeCard`
tiles belong to. Nine papers share the same four section names, so nine copies of
the row would say the same thing nine times; the switcher says it once. The
choice is local state, not a route, because switching a label should not feel
like navigation. A paper with fewer sections (the 7–8 papers have no Writing)
simply renders fewer tiles.

The switcher is a group of toggle buttons (`aria-pressed`), not ARIA tabs:
tabs owe the keyboard arrow-key model and an associated panel, and this is a
filter over one grid whose cards are links. Each button carries its own
`:focus-visible` ring, because the app has no global focus style.

### Task card

The question card is a single flat sheet: one elevated fill and one hairline
border. It used to carry a pinned OPRI watermark behind the task text, which
needed an absolutely positioned overlay, `overflow: clip` to trim the mark at the
rounded corner, `isolation: isolate` to keep it in the card's stacking context, a
`ResizeObserver` to decide whether the mark pinned or centred, and translucent
answer controls so the mark could read through them.

All of that is gone. A brand mark under the words of a reading task competed with
the thing the page exists for, and every rule above existed only to serve it.
Removing the mark removed the whole apparatus: the card has no positioning, no
isolation, no clip, and answer controls take the same flat `var(--sunken)` fill as
any other input. Selected states add a tint, nothing more.

## Focus timer

The countdown is a module-level store (`lib/focusStore.ts`) driven by a
wall-clock deadline, so it keeps running while the user navigates away from
`/focus`.

`SidebarTimer` (`src/layout/Sidebar/SidebarTimer.tsx`) is the only place it
surfaces outside `/focus`. It sits at the bottom of the navigation rail, above
the account row:

| State                    | Rail shows                          |
| ------------------------ | ----------------------------------- |
| running                  | amber digits, phase + mode chip, play head |
| paused part-way          | dimmed digits, play button          |
| untouched or finished    | neutral digits, play button         |

The digits link to `/focus`; the transport button starts and pauses in place.
Collapsed (72 px, or ≤1100 px), the rail hides the label and total, stacks the
digits under the button and keeps the progress bar and the mode chip.

The clock was previously mirrored into `document.title`. That was removed: a
tab title is a poor timer — it is invisible while the app is focused, it
duplicates the clock, and it collides with the browser's own tab affordances.
One timer, one place. There is still **no floating dock**, so the bottom-right
corner belongs to the toast stack alone.

Last-minute states match the `/focus` clock: `.is-low` (≤60 s) turns the
digits red, `.is-critical` (≤30 s) pulses them, with a reduced-motion fallback.

The rail's head row names the **timer type**, not just the phase: `помодоро` or
`сессия`, amber like the rest of the timer block. Phase alone is ambiguous —
`работа` and a plain session are the same word for different things. The
expanded rail has room for the full word; collapsed, the chip shows `пом` /
`сес` (two spans, swapped by CSS). The chip's `aria-label` and `title` always
carry the full phrase.

For Pomodoro the head row also shows the cycle position as `x/4` where the
plain timer shows the phase length (`25 мин`). The number is 1-based and a
**break belongs to the round it follows**: work round 1 and the short break
after it both read `1/4`. The store counts completed work rounds, so the last
break wraps to `0`; that is the long break after round `cycle` and reads `4/4`.
The `title` spells it out (`Круг 1 из 4`).

`pomodoroRound()` in `lib/focusStore.ts` owns that arithmetic; the rail, the
dashboard card and the `/focus` panel all format its result, so the three
surfaces cannot drift apart. The `/focus` panel names the phase in full
(`короткий перерыв · круг 1/4`), the rail and the card are one line and share
the shorter `· раунд x/y`.

The dashboard's **Фокус** module reads the same store and always shows the
**mode**, not just the clock: the same chip plus a status line (`работа ·
раунд x/4` / `перерыв · раунд x/4` / `сессия N мин`). Without it, 25:00 on the
dashboard is ambiguous — a Pomodoro work round and a plain 25-minute session
look identical. See the `mode` / `phase` / `round` fields in
`lib/focusStore.ts`.

The `/focus` clock is not a card. It has no fill and no outline of its own: the
digits and a 2px progress rule sit directly on the panel, and that rule is also
the divider between the counter and the duration row. Selection is carried by
colour — an underlined tab for the mode, an amber figure for the preset — rather
than by filled or outlined pills. The `Старт` button is the one solid amber
control on the page.

The sidebar mirror stays rail-neutral and is not a widget: no outer box, no
filled well, just the label row, the digits and the same draining line, so the
rail does not compete with the navigation above it.

## Stores

There is no Redux/Zustand. State is module-level stores plus context:

| Store                 | Mechanism                        | Persistence                             |
| --------------------- | -------------------------------- | --------------------------------------- |
| `lib/theme.ts`        | `useSyncExternalStore`           | `localStorage["praxis-theme"]` — the *choice*, not the resolved theme |
| `lib/prefs.ts`        | `useSyncExternalStore`           | `localStorage["praxis-reading"]`, `praxis-ui-sound`, `praxis-timer-sound`, `praxis-warn-10` |
| `lib/focusStore.ts`   | `useSyncExternalStore` + ticker  | `localStorage["praxis-focus-v2"]` + `notes/focus` |
| `lib/levelStore.ts`   | `useSyncExternalStore`           | `localStorage["praxis-level-v1"]` + `notes/level` |
| `lib/attemptStore.ts` | `useSyncExternalStore`           | `localStorage["praxis-attempts-v1"]` + `notes/attempts` |
| `lib/listeningPlayer.ts` | `useSyncExternalStore` + one shared `HTMLAudioElement` | none — the element lives for the page view |
| `lib/trajectory.ts`   | pure functions, no state         | none — aggregates attempts + focus sessions for `/progress` |
| `lib/recommend/feedbackStore.ts` | `useSyncExternalStore` | `localStorage["praxis-rec-feedback-v1"]` + `notes/rec-feedback` |
| `lib/recommend/signal.ts`, `engine.ts` | pure functions, no state | none — recommendations and their evidence |
| `lib/ml/*`            | pure functions, no state         | none — features, the model, `loadModel` reads a static file once |
| `lib/levels.ts`       | pure functions, no state         | none — XP maths and the ladder only      |
| `lib/grading.ts`      | pure functions, no state         | none — grades one question against its key |
| `lib/storage.ts`      | synchronous cache + debounce     | `localStorage` mirror + `progress` table |
| `lib/paperStats.ts`   | pure functions, no state         | reads progress through `paperStorageIds` |
| `lib/plural.ts`       | pure functions, no state         | none — Russian plural forms              |
| `lib/reviewStore.ts`  | tiny `useSyncExternalStore`      | none — the current review, in memory     |
| `auth/AuthContext`    | React context                    | server session cookie                   |

The stores live outside React deliberately: the focus timer must keep running
while the user navigates away from `/focus`, and `SidebarTimer` reads the same
snapshot.

## Levels — Praxis EduXP

The ladder is lifetime and unbounded: `xpForLevel(n)` is a formula, not a table,
so there is always a next rung. Titles come from `titleFor()` — eight named
tiers, then the top tier is numbered (`Laureatus II`, `Laureatus III` …).

The **curve is geometric, not linear**: each level costs 20% more than the one
before, starting at `XP_BASE = 2000` for level 2.

```
threshold(n) = 2000 · (1.2^(n−1) − 1) / 0.2
```

| Level | Cumulative XP | Gap |
| ----: | ------------: | --: |
| 2     | 2 000         | 2 000 |
| 3     | 4 400         | 2 400 |
| 4     | 7 280         | 2 880 |
| 5     | 10 736        | 3 456 |
| 6     | 14 883        | 4 147 |
| 7     | 19 860        | 4 977 |
| 8     | 25 832        | 5 972 |
| 9     | 32 998        | 7 166 |

A linear rule (`level × 1000 / 5`) would have made every level the same effort,
so level 10 would cost no more than level 2 — the opposite of "progressively
harder". The growth factor is a single constant (`XP_GROWTH`) precisely so the
slope can be retuned without touching the store, the UI or the docs table.

**Titles are Latin** — Latin words, not English words that merely use the Latin
alphabet. The ladder runs from legionary recruit to laurelled scholar: `Tiro`,
`Discipulus`, `Peritus`, `Eruditus`, `Exercitatus`, `Doctus`, `Magister`,
`Laureatus`. Past the end, the top name is numbered in Roman numerals
(`Laureatus II`, `Laureatus III` …). `EDUXP_NAME` (`"Praxis EduXP"`) is the
brand string used wherever the score is labelled.

XP is a **mixed coefficient** (`XP_WEIGHTS` in `lib/levels.ts`), not a click
counter:

| Source             | XP each | Why |
| ------------------ | ------- | --- |
| Correct answer     | 30      | Accuracy is the point of the trainer |
| Answer (any)       | 6       | Practice that goes wrong still counts |
| Focus minute       | 1       | A trickle; five hours at the timer must not outrank one run through the paper |

Calibration against the 233 tasks across the three papers: a first run through
one paper with ~60% accuracy pays ≈ 1 950 XP (answers plus focus minutes) — just
under level 2, i.e. one solid week. A flawless run pays ≈ 2 800. A rerun of the
same paper pays only ≈ 450 XP plus focus minutes, because the accuracy bonus is
capped by `solved`, so the ladder cannot be farmed by re-checking one mock.

That cap is also the honest limit of the ladder today: past the first run, XP
comes almost entirely from `answered` and focus minutes, so levels beyond ~3 are
reachable by steady practice across the three papers rather than by re-checking
the same mock.

Awards happen through `lib/levelStore.ts` only, and **only when the run is
completed**:

- `awardRun(runId, graded)` — the single answer-awarding path. It runs when the
  student presses «Проверить», never while the paper is open. Every graded
  answer counts toward `answered`; each correct one is added to `solved`. An
  in-memory `paidRuns` set keyed on the run id makes a second check of the same
  run pay nothing — but `restartRun()` mints a fresh id, so re-practising is
  real work and pays again.
- `awardFocusMinutes(minutes)` — completed **work** sessions only. Pomodoro
  breaks are not study time.

Correctness is checked by `lib/grading.ts` against the key that already ships in
the content (`correctAnswer` / `correctHighlights`); the 74-task paper has 73
keys, the Writing task has none and is effort-only. **Nothing is shown back to
the student until «Проверить»** — a level that rose on a correct click, or a
green navigator dot, would be an answer key sitting on screen during a timed
paper.

The navigator is not exempt from that, but it is allowed to stop pretending once
the paper is over: when `useReview()` returns an attempt, `PaperView` reads the
stored per-question verdicts from `attemptStore` and colours the rail green /
amber / red. Before that moment it shows progress only. The verdict classes are
derived from stored results, never re-graded in the view.

Counters are three numbers plus a key list: `answered`, `solved`, `focusMinutes`.
Answers themselves stay in memory. `solved` is a set of mastered task keys, so
the accuracy bonus is lifetime-once per task; `answered` is unbounded, which is
what makes the ladder a lifetime one. The note payload is capped at 1000 solved
keys (~25 KB, against the server's 32 KB slot) — far above today's content.

The level surfaces in three places and nowhere else: the `EduXpPanel` on the
dashboard, an amber-tinted toast when an award lands, and the sidebar account
row. `levelTier()` maps a level to one of five bands for the **sidebar name
effect only**; the username shifts colour and gains a halo at the top band.

The dashboard panel is **one colour end to end** — and on the dashboard that
colour is amber: border, fill, level number, rank name, progress bar and
percentage all take `--opri`. The focus module next to it is amber too, while the
paper and section modules stay purple. The one-colour rule is dashboard-scoped;
see [design-system.md](design-system.md#colour-rules).

It is also the dashboard's **largest module**, and the last thing in the grid
after the paper, the focus timer and the section list. The rung is set at 76px
and the panel uses wider padding than `.panel` (hence the `.panel.eduxp-panel`
selector — `page.css` is injected after the component stylesheets, so a
single-class rule would lose the padding/border overrides).

## Modules — the PDF library

`/modules` is course material, not per-account content, and it is **read-only
for everyone**. There is no upload form, no delete button and no admin role
anywhere in the product — a file appears because it exists in one of two folders.

`Modules.tsx` is the **single place the two sources are merged**, and that is the
part worth knowing here:

| Source | Listed by | File URL | Exists on Vercel |
| ------ | --------- | -------- | ---------------- |
| `public/modules` | `listStaticModules()` — fetches `manifest.json` | `/modules/…` (CDN) | yes |
| `DATA_DIR/modules` | `api.listModules()` — `GET /api/modules` | `/api/modules/:id/file` | no |

Both use the same contract: the filename is the title and the subfolder chain is
the tag (see `docs/backend.md`). A duplicate id resolves to the **disk** copy, so
a developer iterating on a local file is not shadowed by the build's copy, and
`ModulePdf.source` (`"static" | "disk"`) travels with the row so `PdfReader`
knows which URL to open.

A missing disk library is **not an error**. `/api/modules` returns an empty list
on Vercel by design, and the page must still render the committed catalogue. If
both lists are empty it shows the normal «Пока пусто» state; there is no error
state on this page at all now, because the only remaining failure (the manifest
not existing) is also a valid state — a checkout with no library.

- `src/views/Modules.tsx` — the list, grouped by tag, the merge, plus the reader
  host.
- `src/components/PdfReader/` — the viewer. pdf.js (via `src/lib/pdf.ts`) does
  the parsing and rasterising; **all chrome is hand-built**: toolbar, pager,
  zoom, fit-width, fullscreen, keyboard map and page tracking.
- `src/lib/pdf.ts` — the only place that imports `pdfjs-dist`. It is a dynamic
  `import()`, so pdf.js ships as its own lazy chunk and never loads for someone
  who does not open a file.

The viewer renders **only pages near the viewport**, driven by an
`IntersectionObserver` rather than by scroll maths, so a 200-page scan does not
allocate 200 canvases on open. The pager follows the scroll position in the other
direction; jump-to-page scrolls the target into view. The reader sits below the
beta ribbon (`inset: var(--ribbon-h) 0 0`), so it never covers the release label.

**Keyboard map.** The reader is a full-screen dialog with no text to type into
and no page behind it, so bare keys are unambiguous here — unlike the paper,
where every binding risks writing an answer. `PdfReader` binds one window
listener, reads its callbacks through a ref, and binds it **once**: `onClose` is
an inline arrow in the library list, so keying the effect on the callbacks would
rebind on every scroll frame that moved the page counter.

| Key                     | Action |
| ----------------------- | ------ |
| `→` / `PageDown` / `J`  | next page |
| `←` / `PageUp` / `K`    | previous page |
| `Home` / `End`          | first / last page |
| `+` / `−`               | zoom in / out |
| `0`                     | fit width |
| `1`                     | 100% (true 1:1, not fit) |
| `F`                     | fullscreen |
| `G`                     | focus the page field |
| `Esc`                   | close — unless in fullscreen, where it only leaves fullscreen |

`0` and `1` are different intentions and stay different keys. Modified chords
are declined outright (Ctrl/Alt/Cmd), so browser zoom and print keep working,
and so are `input`/`textarea`/`select`/contenteditable targets — which is why
typing a page number after `G` moves nothing. Every key is also in the tooltip
of the control it maps to.

The list groups by tag and drops the tag heading when it would just repeat a
folder name per row. Page counts are not stored with the file — the reader
reports `numPages` on first open and the view caches it, so the list can show
`12 стр.` next time. That write is first-write-wins and only ever affects a
hint; it cannot change what is served.

## Notifications

`NotificationCenter` listens for a `notify` `CustomEvent` on `window`:

```ts
notify({ title, description?, type, duration? });
```

`notify()` from `src/lib/notify.ts` is the only dispatcher — never build the
`CustomEvent` inline.

**All copy lives in `src/content/notifications.ts`.** No call site carries a
string of its own, so editing wording is a one-file job:

| Export                  | Entry                | When |
| ----------------------- | -------------------- | ---- |
| `TIMER_NOTIFICATIONS`   | `tenMinutesLeft`     | 10 min left on the mock, if «Напоминание за 10 минут» is on |
|                         | `timeUp`             | the mock clock reaches zero |
| `FOCUS_NOTIFICATIONS`   | `sessionFinished(m)` | plain focus session ran out |
|                         | `workFinished(m, long)` | Pomodoro work round ran out; `long` picks the long-break copy |
|                         | `breakFinished`      | Pomodoro break ran out |
| `ACCOUNT_NOTIFICATIONS` | `passwordChanged`    | password changed from Settings |
| `XP_NOTIFICATIONS`      | `awarded(gained, total, title)` | any XP payout (see below) |
|                         | `unchanged(total, title)`       | a check that paid nothing |

`type` drives the icon and accent: `success` (green tick), `warning` (amber
triangle), `danger` (red cross), `info` (neutral). Omit `duration` for the
**6.5 s** default. Entries that interpolate runtime values are functions; the
rest are plain objects so the whole catalogue reads at a glance.

`notify()` also takes two optional fields:

- `key` — toasts with the same key **replace** each other instead of stacking.
  An award re-reads the same card, so a finished run shows one number rather
  than a queue.
- `confetti` — fires the celebration burst (see below).

Toasts sit in the **bottom-right** and stack upward (`flex-direction: column`,
so the newest lands closest to the corner). Nothing else occupies that corner —
see [Focus timer](#focus-timer).

### XP awards

`announceXp()` (`src/lib/xpAnnounce.ts`) is the only place an award is
announced. **Every XP payout fires a confetti notification** — never call it
quietly — and it passes `force: true` so an award earned by checking a timed
paper is not swallowed by quiet mode.

Award and level-up are inseparable there: `announceXp()` computes the level the
account had *before* the payout (`award.xp - award.gained`) and calls
`levelUpIfCrossed(before, after)`. Because every award goes through this one
function, no caller can grant XP and forget the celebration — and a payout that
crosses two thresholds announces the final level once, not twice.

### Level up

`src/lib/levelUp.ts` is a tiny event bus mirroring `notify`'s shape
(`announceLevelUp` / `onLevelUp`), and `LevelUpOverlay` — mounted in `Layout` —
renders the card. It shows the old → new level, the new Latin title and the XP
remaining to the next rank, then dismisses itself after 3.4 s or on pointer /
Escape. It sits at `z-index: 460`: above confetti (450) so the message is never
buried in it, below the beta ribbon (500) so it can never cover the release
label.

### Confetti

One burst, one place: `Notification.tsx` portals a `.confetti-layer` to
`document.body`, fixed `inset: 0`, `z-index: 450`, 72 deterministic pieces
falling from above the viewport to below it with per-piece `--x / --drift /
--rot / --delay / --dur`. The portal is not decoration — the toast card clips
its own overflow, so a burst rendered inside it would be cut off at the corner.
The layer covers the **whole viewport**, not the toast's corner.

Durations are 2600–3600 ms: long enough to read as a celebration rather than a
flash, short enough not to get in the way of the score the student is about to
look at. The layer covers the whole viewport and is hidden entirely under
`prefers-reduced-motion: reduce`.

### Quiet mode

`src/lib/quiet.ts` is a runtime flag, not a preference. `PaperView` sets it for
the lifetime of a **timed** paper (`isPractice` exempt), and both `notify()` and
the timer cues (`lib/timerSound.ts`) drop everything while it is on. A Pomodoro
left running in another tab must not announce a break over a mock. The paper's
own messages — the 10-minute warning, time-up and the check award — pass
`force: true` to opt back in.

`finish()` in `focusStore` also carries a re-entrancy guard: a backgrounded
ticker can wake after the deadline was already handled, and without the flag the
same session produced two toasts and two finish cues.

## Polls

Two components, both server-backed (no local mirror — a poll answer on one
device should be the same answer on another):

| Component                     | Where        | Does                                  |
| ----------------------------- | ------------ | ------------------------------------- |
| `components/Polls/Polls.tsx`  | `/dashboard` | shows the first unanswered poll, saves each answer as it is given |
| `components/Polls/PollAdmin.tsx` | `/admin`  | list / compose / results, three views in one panel |

`Polls` is deliberately silent on failure. A poll is optional furniture; a
500 or a 401 must not put an error on the dashboard. When there is nothing to
answer it renders `null`, so no empty rectangle appears.

The student answer controls use the app's "tint, never fill" grammar: a chosen
answer gets `--accent-soft` background and `--accent` border, never an opaque
fill. The admin result bars use OPRI amber, because they are a reporting surface
rather than an action.

The composer keeps its draft in local state only. Nothing is sent until
«Отправить», because an abandoned form should not leave a broken poll behind.

## Models

`components/ModelStatus/ModelStatus.tsx` on `/admin` shows one row per model
(`исход попытки`, `возврат`, `ранжирование`) with held-out accuracy, baseline and
row count — or `не обучена` when `public/models/<name>.json` is absent, which is
the normal state at beta volume. Numbers only, no prose.

Loading is soft by design: `lib/ml/artifact.ts` resolves every failure to `null`
and memoises it, so a missing model is one failed request per session, never a
broken panel. `docs/ml.md` explains the three models and the quality gate.

## Attempt history

`lib/attemptStore.ts` keeps a per-account log of checked runs and feeds the two
tables on `/papers` (`components/AttemptHistory`).
A row stores the numbers the UI needs plus a clipped per-question outcome
(`results`, each `given`/`key` truncated to 120 characters):

```
{ id, paperId, scope: "mock" | "practice", sectionId?, label,
  startedAt, finishedAt, spentSec, graded, correct, answered, total, xp,
  results: [{ id, correct: boolean | null, given, key? }] }
```

- **Mock and practice never merge.** A timed paper and one drilled section are
  not comparable, so `useAttempts(paperId, sectionId)` returns them as two lists
  and the page renders two tables. `is-best` marks exactly one row, and only
  when there are at least two attempts to compare.
- **Caps and budget.** `MAX_MOCK = 10`, `MAX_PRACTICE = 20`; on top of that
  `trimToBudget()` drops the oldest rows until `JSON.stringify({ attempts })` is
  ≤ 28 KB, because the server note slot is 32 KB and failing at the server after
  a run the student just worked for is not acceptable.
- **Storage.** `localStorage["praxis-attempts-v1"]` for an instant paint, plus
  the `notes/attempts` slot so history follows the account. Hydration unions by
  `id` — attempts are discrete events, so unlike the level counters there is no
  max to take.
- **Deleting** a row removes it from both copies and re-syncs.

### Re-reading a run — `/review/:attemptId`

History rows are links, not static text. Clicking one opens `views/PaperReview`,
which replays the stored strings: every question in the run, the answer that was
committed, and the key, grouped by section. It **reads the row, it does not
re-grade** — re-grading would compare today's answers with today's key, but the
page exists to show what was actually typed on the day, and the row is the only
witness to that.

Questions are matched back to content by `id` so the prompt can be re-read. That
prompt sits behind a `<details>` disclosure: a mock is ~74 tasks and several share
a long passage, so expanding them all would push the answers — the reason the
page exists — off the screen. A row whose id no longer exists in the content
still renders from its stored strings rather than disappearing from the record.
The page has a **only mistakes** filter, which is the reason most students open
it. Delete stays outside the link on the history row, so opening a review and
deleting a run cannot be the same click.

`lib/reviewStore.ts` is a different thing: it holds the *current* review only —
the id of the attempt a live `PaperView` is showing keys for. It is in memory, so
a reload returns to the paper rather than to a stale key view. `/review/*` does
not use it; that page is driven by the URL alone.

## Trajectory — `/progress`

The student's progress over time. `lib/trajectory.ts` is pure — every function
takes the data and `now` as arguments — and `views/Progress.tsx` draws it with
hand-made SVG and CSS bars. No charting library is installed: a library would
bring its own colours and animation model, and the design here is a flat stroke
on `--panel-bg`. **The screen is amber-free by decision:** purple carries
accuracy and task time, focus is a diagonal hatch of the same purple, and the
practice series on the accuracy line is neutral `--text-secondary`.

Four blocks, in order:

- **Итоги** — checked attempts, pooled accuracy, best mock, streak, active days.
  The streak counts consecutive local days with an attempt or a focus session,
  starting today or, if today is still empty, yesterday.
- **Точность по попыткам** — a line over the graded attempts' `correct/graded`
  percentages, oldest first. The `Все попытки` / `Пробники` / `Практика` toggle
  is a `role="group"` of `aria-pressed` buttons, matching the practice variant
  switcher; each point answers hover, focus and click through the readout under
  the chart. The curve is a clamped Catmull-Rom path over a flat translucent
  area (`opacity: 0.1` of the stroke colour, no gradient) with a dashed
  crosshair to the active point; mock attempts are solid discs and practice
  attempts hollow rings. A single attempt draws no line or area but keeps its
  dot, crosshair and readout. The line animates in with `stroke-dashoffset`
  (`pathLength=1`) and the dots scale in staggered; the dot animation uses
  `backwards` fill and a base `transition`, so once it lands a hover just scales
  the dot. Mock points are purple solid discs, practice points neutral hollow
  rings. The geometry is responsive: a 720×240 viewBox on desktop and a 360×220
  one below 620px (subscribed media query, at most three x-ticks) so the 10px
  axis labels stay legible on a phone. All entrance animations are off under
  `prefers-reduced-motion`.
- **Активность** — a 14-day window, stacked per day: minutes inside checked runs
  (`spentSec/60`) in solid purple, completed focus-session minutes in a
  diagonal purple hatch (`repeating-linear-gradient(-45deg, …)`) — a second
  treatment, not a second colour. There is
  no full-height column track — only bars, with an empty day marked by a short
  hairline on the baseline. Hover or focus on a day with work shows its total in
  a pill above the bar and echoes the date and total in the legend note; the
  plot rests quiet with nothing active.
- **По разделам** — pooled accuracy per section id. `Attempt.layout` (the
  `[sectionId, count]` partition stored at check time) splits the flat `results`
  list, because question ids repeat in every section. Rows written before
  `layout` existed fall back to `sectionId` for practice runs; a mock without a
  partition is skipped rather than guessed. Each 0–100 bar carries a 50%
  hairline tick.

Chart entrance motion is slow and eased rather than a snap: line 1.7s, area
1.6s fade, dots 0.8s, activity bars 0.95s, section bars 1.05s, staggered delays
that cap out (see [design-system.md](design-system.md#motion)).

**What is deliberately not plotted.** `levelStore` keeps lifetime counters
(`answered`, `solved`, `focusMinutes`) with no timestamps. A cumulative mastery
curve would have to place today's total at older dates, which invents history;
the current totals are shown in the summary instead. The data window is also
bounded by `attemptStore`'s caps (10 mocks, 20 practice runs) — the screen says
"проверенных попыток", not "за всё время".

The empty state is a single panel with two links (`/papers`, `/focus`) rather
than four empty charts. An account with only a Writing attempt (zero graded)
gets the summary and activity blocks but the line chart shows its own «Пока нет
проверенных работ» card. `scripts/test-trajectory.mjs` pins the arithmetic.

## Copy protection

`PaperView` calls `useCopyGuard()` (`src/lib/useCopyGuard.ts`). It cancels
`copy`, `cut`, `dragstart` and `contextmenu` anywhere inside `.paper-view`, and
`PaperView.css` sets `user-select: none` on the task card, the sticky top sheet
(header + result strip) and the navigator.

Inputs, textareas and contenteditable elements are excluded in both layers — a
student must be able to select and edit their own answer.

This is a deterrent, not security: prompt text is still in the DOM and in the
bundle. It stops select-all → paste into a chatbot, which is the realistic
threat.

## Design layer

CSS is imported once in `src/main.tsx` in a fixed order:

1. `design/tokens.css` — palettes, radius, motion, semantic colours
2. `design/typography.css` — font tokens and role classes
3. `design/stroke.css` — the `.stroke-count` countdown-rule utility
4. `design/motion.css` — shared easing/keyframes
5. `styles/globals.css` — reset and base elements
6. `styles/page.css` — page scaffold, panel grid, bars, metrics

Component and view stylesheets are imported by their own modules. See
[design-system.md](design-system.md).

Two legacy stylesheets (`src/styles/tokens.css`, `src/styles/typography.css`,
`src/styles/utilities.css`, `src/styles/animations.css`) are not imported by
`main.tsx` and are superseded by `src/design/`. They are safe to delete; see
[contributing.md](contributing.md#known-gaps).

## Sounds

Two distinct systems, both gated by a preference in Settings:

- **UI feedback** — nine `.mp3` files in `src/assets/sfx/` (answer select,
  question switch, bookmark, review, save, jump in, sidebar select, collapse,
  notification) played through `<audio>` refs. All call sites go through
  `playCue()` in `src/lib/uiSound.ts`, which returns early when `"Звуки
  интерфейса"` is off and swallows a blocked `play()`. The login screen is
  deliberately silent; it had sounds added for it once and they were removed.
  The checking moment plays `review` as the keys appear, so the one transition
  that ends the exam is audible.
  MP3 rather than Ogg Vorbis on purpose: Safari and every iOS browser cannot
  decode Vorbis, so an `.ogg` cue is simply silent on a phone or an iPad. The
  files are short mono 96 kbps clips, a few kilobytes each.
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

## Password rules

`src/lib/password.ts` is the single source of the account password policy, and
it is shared by the two forms that set a password — register mode on `/login`
and «Сменить пароль» in `/settings`:

```ts
PASSWORD_MIN = 8;  PASSWORD_MAX = 200;
PASSWORD_HINT = "Не короче 8 символов и хотя бы одна цифра";
checkPassword(value) → string | null   // message, or null when valid
```

It **mirrors `server/validate.js`** (length window, at least one digit; letters
are not required, so a passphrase of digits and symbols is accepted). The client
copy exists so the student is told before the round-trip; it
is not a security boundary, and if the server rule changes both sides must.

Both forms render `PASSWORD_HINT` directly under the field, so the rule is
visible *before* typing. On submit, `checkPassword()` runs first and its message
goes into the form's normal error slot — no round trip to learn that a password
is too short.
