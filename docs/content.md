# Content

Papers are TypeScript modules in `src/content/papers/`, registered in
`src/content/index.ts`:

```ts
import municipal2026 from "./papers/municipal2026";
import municipal2026Nine from "./papers/municipal2026Nine";
import municipal2026Eight from "./papers/municipal2026Eight";
import municipal2025 from "./papers/municipal2025";
import municipal2025Nine from "./papers/municipal2025Nine";
import municipal2025Eight from "./papers/municipal2025Eight";
import municipal2024 from "./papers/municipal2024";
import municipal2024Nine from "./papers/municipal2024Nine";
import municipal2024Eight from "./papers/municipal2024Eight";

export const papers = [
  municipal2026,
  municipal2026Nine,
  municipal2026Eight,
  municipal2025,
  municipal2025Nine,
  municipal2025Eight,
  municipal2024,
  municipal2024Nine,
  municipal2024Eight,
];
```

The library holds the municipal-stage variants for `2026–2027`, `2025–2026` and
`2024–2025` — 10–11, 9 and 7–8 in each — so a student can sit the variant for
their own grade, and the older years double the set. Order matters only for
display: `papers[0]` is what the dashboard features as "the current variant".
Hardest first, then newest year, so the dashboard leads with the oldest
student's current paper.

The 2026–27 ids carry the full grade suffix (`municipal-2026-10-11`,
`municipal-2026-9`, `municipal-2026-7-8`). Bare `municipal-2026` is **not** one
of them, for the same reason bare `municipal-2024` is not a 2024–25 id: a
year-only key is already taken by another paper's `legacyIds`.

The 2024–25 ids carry the full grade suffix (`municipal-2024-10-11`,
`municipal-2024-9`, `municipal-2024-7-8`). The bare `municipal-2024` is **not**
one of them: it is a `legacyIds` entry of the 2025–26 10–11 paper, kept so its
stored history still resolves.

Two lookups walk the list rather than assuming one paper:

- `paperById(id)` also matches `Paper.legacyIds`, so a renamed paper still
  resolves from an old URL or a stored attempt row;
- `paperStorageIds(paper)` returns every id its saved state may live under.

Anything that reads progress or history by id must go through these — see
[Renaming a paper](#renaming-a-paper).

The resource library is content too, and follows the same rule: it is edited in
`src/content/resources.ts` and ships with the build, so there is nothing to
migrate per account. Every link lives in a `ResourceGroup`; the page renders the
groups in array order, so put the most important one first. `note` should say
what you get from the link rather than repeat its title. See
[Adding a resource](#adding-a-resource) below.

## Data model

`src/types/paper.ts`:

```ts
interface Paper {
  id: string;            // URL-safe, e.g. "municipal-2025-10-11"
  legacyIds?: string[];  // ids it was stored under before a rename
  title: string;         // "Муниципальный этап ВсОШ"
  year: number;
  level: string;         // "10–11 классы"
  duration: number;      // whole-paper clock, minutes
  sections: PaperSection[];
}

interface PaperSection {
  id: string;            // "listening" — appears in /practice/:paperId/:sectionId
  title: string;         // "Listening (15 min)" — the parenthesised part is parsed
  duration?: number;     // optional override; otherwise parsed from the title
  questions: Question[];
}
```

`duration` in a section title is parsed by `/\((\d+)\s*min\)/i`
(`src/lib/paperStats.ts`). Keep the format `Name (NN min)` if you want the
dashboard to show per-section minutes.

### Question types

| `type`            | Fields                                          | Renderer                        |
| ----------------- | ----------------------------------------------- | ------------------------------- |
| `"mcq"`           | `options: string[]`, `correctAnswer: number`     | `types/MCQ`                     |
| `"multi"`         | `options: string[]`, `correctAnswers: number[]`  | `types/Multi`                   |
| `"short"`         | `correctAnswer: string`, optional `accept`, `format` | `types/ShortAnswer` / `LetterChoice` / `TableTask` / `MatchTask` |
| `"long"`          | — (free text, needs >5 chars to count as answered) | `types/LongAnswer`            |
| `"truefalse"`     | `correctAnswer: boolean`                         | `types/TrueFalse`               |
| `"error-highlight"` | `correctHighlights: number[]`                  | `types/ErrorHighlight`          |
| `"none"`          | —                                                | prompt only, no input           |

Every question also has:

- `id` — unique within its section. Dotted ids (`"1.7"`) are the convention: the
  part after the last dot is the item number the prompt refers to, and the part
  before it is the task number. Both `src/lib/taskParse.ts` and the navigator
  labels depend on this.
- `title` — shown in the page header. `"Task 1 - Item 7"` renders as "Task 1"
  for a grouped page; keep the `- Item N` suffix so the strip works.
- `task` — optional grouping key. Consecutive questions with the same `task`
  collapse into one page (see `buildSteps` in `src/lib/taskSteps.ts`).
- `context` — optional shared material (reading passage, sentence bank, word
  box). Printed once above a grouped task by
  `components/QuestionRenderer/TaskContext.tsx`; the renderers that already own
  the context (`ClozeChoiceTask`, `WordFormationTask`) read it themselves.
- `prompt` — the markup block, see below.
- `userAnswer` — must be present as a literal; the renderer mutates it.

`"none"` questions are section intro pages (rules, points, credits). They are
excluded from every count in `getPaperStats`, so they never inflate the total.

### Multiple answers

Two shapes, deliberately different:

- **Alternative spellings** — `accept?: string[]` on a `"short"` question. Every
  entry is graded as equal to `correctAnswer`, after `normalize()` folds case,
  spacing and trailing punctuation. Use it for answers the paper prints in more
  than one form (`hurry` / `Hurry on`, `15` / `(15)`).
- **Select all that apply** — `type: "multi"` with `correctAnswers: number[]`.
  Graded as an **exact set**: a superset is wrong. `Multi` renders checkboxes,
  not radios, and is never conflated with `"mcq"`.

Do not fake a multi-select with several `"mcq"` items — one item means one point.

## Prompt markup

Prompts are parsed by `src/lib/questionPrompt.ts` and rendered by
`components/QuestionRenderer/QuestionPrompt.tsx`. The conventions:

| Markup               | Renders as                                          |
| -------------------- | --------------------------------------------------- |
| `\| line of rules`   | a task instruction paragraph (consecutive `\|` lines join into one block) |
| `# Heading`          | large heading                                       |
| `## Heading`         | subheading                                          |
| `A) …` … `K) …`      | a lettered bank (selectable cards for letter tasks)  |
| `1. …`               | a numbered item line                                |
| `-> …`               | item line with the arrow removed                    |
| `• …`                | bulleted list                                       |
| `Example: …` / `Comment: …` | a muted inline note (no box or rule)        |
| `___` / `---`        | horizontal rule                                     |
| `<audiofile>`        | the "not added yet" card                            |
| `<audiofile path>`   | a listening player for that track                   |
| `*word*`             | italic emphasis — do not use Markdown `**`          |
| blank line           | block separator                                     |

Anything else becomes a paragraph. Raw markup markers must never leak into the
UI — if you add a new convention, add a block kind for it.

### Passage and gap conventions

Several tasks are parsed structurally rather than line by line
(`src/lib/taskParse.ts`):

- **Numbered lines.** `numberedText(prompt, n)` finds the line beginning `n. `
  — it matches by number, not position, because each item's prompt repeats the
  passage. `00.` and `0.` are worked examples and are never matched as items.
- **Worked examples.** `0. sentence` followed by `Answer: "…"` becomes the
  example row. Keep that pairing on consecutive lines.
- **Line correction.** Prompts containing `letter "V" as a tick` render the
  passage | input table. The last item's prompt must contain the whole passage
  (that is what `correctionRows` reads).
- **Sentence transformation.** A block shaped `1. original` / `[cue]` /
  `target ___ (N words)`. The worked example is `0. …` with a `<bracketed>`
  target.
- **Word formation.** The passage follows `Answer: "…"`, gaps are marked
  `(n) ____`, cues sit in `[brackets]` at the end of each item's prompt. A
  leading `# Title` line is lifted into the passage heading, not printed as body
  text.
- **Gapped-text / letter choice.** A bank `A) … N) …` plus a passage with
  `(1) ____` markers. If the answer is a single letter and the prompt says
  "enter the capital letter", `isLetterChoice` switches the widget to the card
  grid automatically — no `format: "letters"` needed (that flag also works).
- **Cloze with options.** A `"mcq"` group whose `context` contains `(n) ____`
  gaps renders as `ClozeChoiceTask`: the passage prints once with its gaps
  numbered, then one row of A–D choices per gap. A leading `# Title` becomes the
  passage heading.
- **Table and matching sets.** `format: "table"` gives label | input rows;
  `format: "match"` gives a letter picker per row, taken from the `A–P` bank in
  `context`. `matching()` items may omit `label` — a gap-fill task keeps its
  numbered blanks in the passage, and the row then prints the number beside the
  picker on one line.

Keep the marker syntax exactly. `error-highlight` relies on `extractSentence`
picking the last plain line of the prompt, so end the prompt with the sentence
to be marked up.

## Authoring helpers

`src/content/papers/authoring.ts` turns a shared task header into the whole run
of questions. Hand-writing those objects makes it easy to drift the item number,
the `task` id and the passage apart; the builders take each once.

```ts
const group = {
  prefix: "2",              // first segment of every id → "2.1", "2.6"
  task: "reading-2",        // shared grouping key; defaults to the prefix
  title: "Task 2",
  instructions: "Read the text and …",
  context: SPEEDAWAY_AD,    // printed once above the items
  start: 9,                 // first item number, when the source starts late
  audio: true,              // listening: one audio slot above the items
};
```

| Builder | Produces |
| --- | --- |
| `trueFalse(group, [{ text, answer }])` | a TRUE/FALSE run |
| `choices(group, [{ stem?, options, answer }])` | a multiple-choice run (omit `stem` inside a gapped passage) |
| `checkboxes(base, options, answers)` | one `"multi"` question, graded as a set |
| `blanks(group, [{ label?, answer, accept?, format? }])` | one-line answers; `format` picks table/match |
| `table(group, [{ label, answer, accept? }])` | `blanks` with `format: "table"` |
| `matching(group, [{ label?, answer }])` | `blanks` with `format: "match"` |
| `correction(group, items, examples)` | a line-correction table |
| `transformations(group, items)` | sentence transformation blocks |
| `wordFormation(group, items)` | a word-formation cloze |
| `intro(id, title, prompt)` | the "you may earn up to N points" card |
| `writing(id, title, prompt)` | a hand-graded long answer |

Conventions the builders encode, and the renderers rely on:

- the instruction lines live in the **first** item's prompt, marked with `|`;
- every item of a grouped task shares one `task` id, which puts them on a single
  page;
- `context` is the reading passage, sentence bank or word box, printed once;
- the item's own number in its prompt matches the last segment of its id,
  because `numberedText` looks the line up by that number.

## Adding a paper

1. Copy an existing module as a template:
   `src/content/papers/municipal2025.ts`.
2. Give it a unique `id` matching `^[a-z0-9][a-z0-9-]{0,63}$` — it becomes the
   URL segment **and** the progress row key. Use the year-and-grade form
   (`municipal-2025-9`), not the year alone.
3. Add `"none"` intro questions at the start of each section, one per section.
4. Group multi-item tasks with a shared `task` id on **consecutive** questions.
5. Register it in `src/content/index.ts`.
6. Check the counts: `getPaperStats` drops `"none"`, so the dashboard total
   should equal the sum of the real items.

`scripts/dump-papers.mjs` prints each paper's step count, item keys and bank
sizes through Vite's SSR loader — useful for checking a transcription against the
source without clicking through the UI.

## Renaming a paper

Never just change `id`. Saved progress, practice slots and attempt rows are all
keyed by it. Instead:

1. Set the new `id`.
2. Put every previous id in `legacyIds`.

Everything that reads by id already walks both lists: `paperById`,
`paperStorageIds`, `loadPaperProgress`, `practiceStorageId`, `getPracticeStats`
and `useAttempts`. A paper with no `legacyIds` simply has one slot.

## Adding a resource

The `/resources` page has no editor on purpose: students read it, the course
author edits it. To change the library, edit `src/content/resources.ts`.

A group marked `pinned: true` is a fixture of the page rather than a category:
it renders above the kind filters, is excluded from their counts, and stays on
screen under every filter. Only the project channel uses it. Everything else is
an ordinary group, ordered by its position in the array.

## The project channel

`https://t.me/opri_start` is linked from three places, and all three read it from
`src/content/links.ts` (`OPRI_CHANNEL`, `OPRI_CHANNEL_LABEL`) so the URL and the
human-readable name cannot drift apart:

| Where            | Component                        | Role                    |
| ---------------- | -------------------------------- | ----------------------- |
| Login screen     | `.login-partner-link` (OPRI wordmark itself) | the only signed-out link to the channel |
| Sidebar rail     | `.sidebar-channel` above the user row | persistent for testers |
| `/resources`     | `Канал проекта`, pinned at the top | always visible, never filtered |

On the login screen there is no separate "Telegram" text link: the OPRI wordmark
is the anchor, and the channel URL is its target. The `aria-label` is
`OPRI — Telegram-канал проекта`.

The sidebar row is labelled «OPRI» and carries the real Telegram mark
(`components/TelegramIcon`), not an icon set's generic `Send` paper plane: the
brand mark is a filled disc and redrawing it as an outline would make it a
different logo. It uses `fill="currentColor"`, so it follows the row's colour
and hover state like the Phosphor icons around it; in the collapsed rail the
label gives way and the `title`/`aria-label` carry the full name.

It is deliberately **not** in `resources.ts` alone: that file is a study library,
and the channel is not a learning material. The resources entry exists so the
link is discoverable, but it lives in its own `Канал проекта` group with
`pinned: true` and `kind: "community"`, so it never reads as coursework and never
behaves as a category. A pinned group renders above the kind filters, is left out
of their counts, and stays on screen under every filter — the page splits pinned
groups off before filtering. Exactly one group is pinned; `pinned` is not a
third state for study groups.

```ts
{
  id: "listening",                       // stable, used as a React key
  title: "Аудирование",
  items: [
    {
      title: "BBC Learning English — 6 Minute English",
      url: "https://www.bbc.co.uk/learningenglish/english/features/6-minute-english",
      kind: "listening",                 // must be one of RESOURCE_KINDS
      tag: "≈6 мин",                     // optional, right-aligned chip
    },
  ],
}
```

Rules:

1. **`url` must be absolute and public** — `https://…`, not `/relative`.
   The page opens it in a new tab and shows the bare domain.
2. **`kind` must exist in `RESOURCE_KINDS`** (`src/types/resource.ts`). It drives
   the filter chips; an unknown value fails the build. A kind with zero items is
   hidden from the chip row automatically, so a new kind needs no other change.
3. **Group order is page order.** Official sources first, then the four exam
   sections, then general language work, then tools.
4. **No dead links.** Spot-check the list before shipping a release; a 404 in a
   curated library is worse than a shorter one.

## Audio

Listening audio ships in `public/listening/`, so it is a **build artefact**: Vite
copies `public/` into `dist/` and every host serves it as a plain static file
(Vercel from its CDN, the Node server from `dist`, the dev server from
`public/`). No route, no session cookie, no volume, and range requests come for
free — which the player needs to seek in a track that is minutes long.

```
public/listening/municipal-2026-10-11/listening-1.mp3
public/listening/municipal-2026-9/listening-1.mp3
public/listening/municipal-2026-7-8/listening-1.mp3
public/listening/municipal-2025-10-11/listening-1.mp3
public/listening/municipal-2025-9/listening-1.mp3
```

A task names its track as the path under `listening/`, without an extension:

```ts
{ prefix: "1", task: "listening-1", title: "Task 1",
  audioFile: "municipal-2026-10-11/listening-1",
  instructions: `…` }
```

`listeningFileUrl()` appends `.mp3`, so a recording must be MP3 to resolve this
way. If a paper needs another container, add the extension to that helper —
it is one line — rather than hard-coding a URL in content.

`<audiofile>` with no path is still valid: it renders a calm "not added yet"
card, which is what an unfinished paper should look like. A named track whose
file is missing shows the same card once the browser reports the load failure,
so a half-finished library never shows a broken control.

**Adding a recording means dropping the file into `public/listening/` and
committing it.** It is exam content, so it belongs in the repository next to
the paper that uses it — the same reasoning as the module documents in
`public/modules`. Only a developer's private `DATA_DIR/modules` folder needs a
server and a volume.

The transport is custom (`src/components/ListeningPlayer/`), not
`<audio controls>`: the native chrome differs per engine, offers a download
affordance an exam should not have, and cannot be themed. The files are served
with range support, so seeking does not restart the download. The CSP allows
`media-src 'self' data:`, so a track must be same-origin.

All listening tasks of one paper name the **same** track (`<paper>/listening-1`),
so the shared audio element in `lib/listeningPlayer.ts` keeps playing from the
same second when the student moves from Task 1 to Task 2. Each task still owns
its own `audioFile` line in content so a future paper with separate tracks per
task works without a code change — only the URL changes the element's source.

## Task papers

The official paper ships the same way, as a **build artefact** rather than a
library file. One PDF holds the tasks, and only the tasks:

```
public/papers/municipal-2026-10-11.pdf
public/papers/municipal-2026-9.pdf
public/papers/municipal-2026-7-8.pdf
public/papers/municipal-2025-10-11.pdf
public/papers/municipal-2025-9.pdf
public/papers/municipal-2025-7-8.pdf
public/papers/municipal-2024-10-11.pdf
public/papers/municipal-2024-9.pdf
public/papers/municipal-2024-7-8.pdf
```

Each is generated from the supplied ВсОШ task PDF by
`scripts/build-paper-pdfs.py`, which adds an OPRI cover and a contents page and
places the exam pages verbatim — copied, never re-typeset. The text stays
selectable and nothing can drift from the official wording. Each source's own
footer number is redacted so one continuous page count runs through the
document.

The keys are deliberately **not** in the file. A student downloads the paper to
practise it on paper, so the file is the exam and nothing else; answers live in
the interactive paper, which grades as you go, and in the separate answer
document the stage publishes. Appending keys would also put the correct option
one scroll away from the task.

The contents page reads section page ranges and times out of the source itself,
so it cannot disagree with the document behind it. It deliberately prints **no
per-section point value**: on these papers the section heads and their task sums
disagree (Use of English is headed 40 points, its tasks add to 45), and that is
the source's inconsistency, not something to surface on a cover. The headline
total is printed once, at the foot of the contents page.

Why static rather than `/api/modules`: that route serves a developer's disk
folder, which cannot exist on Vercel. A task paper changes only when the paper
does, so it ships with the paper — same reasoning as the audio and the committed
module catalogue in `public/modules`, and it gets range requests for free.

A paper opts in with one flag; `paperFileUrl()` and `paperFileName()` build the
link, and the header chip and card button are both rendered from the flag, so a
paper without a PDF has no dead control:

```ts
const municipal2026Nine: Paper = {
  id: "municipal-2026-9",
  taskPdf: true,
  // …
};
```

To rebuild after swapping a source document:

```
python scripts/build-paper-pdfs.py --src <folder with the tasks-engl-*.pdf files>
```

`PAPERS` in the script pairs each slug with its task file, year and totals, so
adding a paper is one entry there plus the `taskPdf` flag in content.

The fonts it needs are OFL licensed and cached in `scripts/pdf-fonts/` on the
first run; that folder is gitignored, so a clean checkout fetches them once.
The build is reproducible: MuPDF's random `/ID` is pinned after saving, so
rebuilding unchanged sources produces byte-identical files rather than a
binary diff on every run. `scripts/build-paper-pdfs.py` is the only place that
writes to `public/papers/`, so a hand-edited PDF there will be overwritten.
