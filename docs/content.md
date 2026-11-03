# Content

Papers are TypeScript modules in `src/content/papers/`, registered in
`src/content/index.ts`:

```ts
import municipal2025 from "./papers/municipal2025";

export const papers = [municipal2025];
```

Order matters only for display: `papers[0]` is what the dashboard shows as
"the current variant".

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
  id: string;            // URL-safe, e.g. "municipal-2024"
  title: string;         // "Муниципальный этап ВсОШ"
  year: number;
  level: string;         // "10-11 классы"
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
| `"short"`         | `correctAnswer: string`, optional `format`       | `types/ShortAnswer` / `LetterChoice` |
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
- `prompt` — the markup block, see below.
- `userAnswer` — must be present as a literal; the renderer mutates it.

`"none"` questions are section intro pages (rules, points, credits). They are
excluded from every count in `getPaperStats`, so they never inflate the total.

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
| `Example: …` / `Comment: …` | a muted note                                 |
| `___` / `---`        | horizontal rule                                     |
| `<audiofile>`        | the audio placeholder card                          |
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
  `target ___ (N words)`, with an optional `Comment: …`. The worked example is
  `0. …` with a `<bracketed>` target.
- **Word formation.** The passage follows `Answer: "…"`, gaps are marked
  `(n) ____`, cues sit in `[brackets]` at the end of each item's prompt.
- **Gapped-text / letter choice.** A bank `A) … K) …` plus a passage with
  `(1) ____` markers. If the answer is a single letter and the prompt says
  "enter the capital letter", `isLetterChoice` switches the widget to the card
  grid automatically — no `format: "letters"` needed (that flag also works).

Keep the marker syntax exactly. `error-highlight` relies on `extractSentence`
picking the last plain line of the prompt, so end the prompt with the sentence
to be marked up.

## Adding a paper

1. Copy an existing module as a template:
   `src/content/papers/municipal2025.ts`.
2. Give it a unique `id` matching `^[a-z0-9][a-z0-9-]{0,63}$` — it becomes the
   URL segment **and** the progress row key.
3. Add `"none"` intro questions at the start of each section, one per section.
4. Group multi-item tasks with a shared `task` id on **consecutive** questions.
5. Register it in `src/content/index.ts`.
6. Check the counts: `getPaperStats` drops `"none"`, so the dashboard total
   should equal the sum of the real items.

Known inconsistency: `municipal2025.ts` exports a 2025 paper with
`id: "municipal-2024"`, so its route is `/paper/municipal-2024`. Fixing the id
would orphan existing progress rows; it was left alone deliberately.

`src/content/papers/oldmunic.ts` is an older, unreferenced variant. It is not in
the registry, so it is not bundled into any page — Vite still typechecks it.

## Adding a resource

The `/resources` page has no editor on purpose: students read it, the course
author edits it. To change the library, edit `src/content/resources.ts`.

```ts
{
  id: "listening",                       // stable, used as a React key
  title: "Аудирование",
  description: "Одна строка: что объединяет ссылки в группе.",
  items: [
    {
      title: "BBC Learning English — 6 Minute English",
      url: "https://www.bbc.co.uk/learningenglish/english/features/6-minute-english",
      kind: "listening",                 // must be one of RESOURCE_KINDS
      note: "Что вы получите от ссылки, а не как сайт называется.",
      tag: "≈6 мин",                     // optional, right-aligned chip
    },
  ],
}
```

Rules:

1. **`url` must be absolute and public** — `https://…`, not `/relative`.
   The page opens it in a new tab and shows the bare domain.
2. **`kind` must exist in `RESOURCE_KINDS`** (`src/types/resource.ts`). It drives
   the filter chips; an unknown value would render as "Другое". Adding a new kind
   means adding it to that array — a kind with zero items is hidden automatically.
3. **`note` is the value of the link**, not a restatement of the title. If you
   cannot say why it is worth opening, drop the link.
4. **Group order is page order.** Official sources first, then the four exam
   sections, then general language work, then tools.
5. **No dead links.** Spot-check the list before shipping a release; a 404 in a
   curated library is worse than a shorter one.

## Audio

`<audiofile>` currently renders a "file not added yet" card; no listening audio
is shipped. Adding it means either:

- extending the markup with a real source (`<audio src="…">`) and teaching
  `parsePrompt` a new block, or
- hosting the audio outside the bundle and storing the URL in the question.

Either way the CSP allows `media-src 'self' data:`, so the files must be
same-origin (or inlined).
