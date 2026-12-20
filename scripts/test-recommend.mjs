/**
 * Unit tests for the recommendation core.
 *
 *   node scripts/test-recommend.mjs
 *
 * These pin the *decisions*, not the wording: which section outranks which,
 * that a dismissal expires, that a model may reorder but never invent a card,
 * and that the signal never carries a question's text. The copy can change
 * freely; a regression here would mean the panel started giving bad advice to a
 * student, which is worse than showing nothing.
 *
 * The modules under test are TypeScript with `import type` only, so Node's
 * type stripping runs them directly — no build step, no bundler.
 */
import { rankLocally, applyRemoteScores, DISMISS_MS } from "../src/lib/recommend/engine.ts";
import { buildSignal } from "../src/lib/recommend/signal.ts";
import { featureRow } from "../src/lib/recommend/provider.ts";

let pass = 0;
let fail = 0;

function check(name, condition, detail = "") {
  if (condition) {
    pass += 1;
    console.log(`  ok    ${name}`);
  } else {
    fail += 1;
    console.log(`  FAIL  ${name}${detail ? ` - ${detail}` : ""}`);
  }
}

const NOW = Date.UTC(2026, 10, 26, 12, 0, 0);

/* --------------------------------------------------------------- fixtures */

function paper(id, level, sections) {
  return {
    id,
    title: `Paper ${level}`,
    year: 2025,
    level,
    duration: 120,
    sections: sections.map((section) => ({
      id: section.id,
      title: `${section.title} (45 min)`,
      questions: Array.from({ length: section.total }, (_, index) => ({
        id: `${index + 1}.1`,
        title: `Task ${index + 1}`,
        type: "mcq",
        options: ["a", "b"],
        correctAnswer: 0,
        userAnswer: null,
      })),
    })),
  };
}

const PAPERS = [
  paper("p-hard", "10-11", [
    { id: "reading", title: "Reading", total: 10 },
    { id: "listening", title: "Listening", total: 10 },
  ]),
  paper("p-easy", "7-8", [{ id: "reading", title: "Reading", total: 8 }]),
];

/** Saved progress per paper. A paper not listed has zero answered answers. */
function stats(rows) {
  return (p) => {
    const saved = rows[p.id];
    const sections =
      saved?.sections ??
      p.sections.map((section) => ({
        id: section.id,
        total: section.questions.length,
        answered: 0,
      }));

    return {
      total: saved?.total ?? sections.reduce((sum, s) => sum + s.total, 0),
      answered: saved?.answered ?? 0,
      sections,
    };
  };
}

/**
 * One attempt. `correct` is how many of the graded items were right; the rest
 * are wrong, which is what a real run looks like.
 */
function attempt(over) {
  const layout = over.layout ?? [];
  const total = layout.reduce((sum, step) => sum + step.count, 0);
  const right = over.correct === undefined ? total : over.correct;

  let index = 0;

  return {
    id: over.id ?? "a1",
    paperId: over.paperId ?? "p-hard",
    scope: over.scope ?? "mock",
    sectionId: over.sectionId,
    finishedAt: over.finishedAt ?? NOW,
    startedAt: NOW - 1000,
    label: "x",
    spentSec: 60,
    graded: total,
    correct: right,
    answered: total,
    total,
    xp: 10,
    results: layout.flatMap((step) =>
      Array.from({ length: step.count }, () => ({
        id: `${(index += 1)}.1`,
        correct: index <= right,
        given: "A",
      }))
    ),
    layout,
  };
}

const HARD_LAYOUT = [
  { id: "reading", count: 10 },
  { id: "listening", count: 10 },
];

console.log("\nrecommend: empty history");

{
  const signal = buildSignal(PAPERS, [], stats({}), 0, NOW);

  check("no runs", signal.overall.runs === 0);
  check("accuracy is null, not zero", signal.overall.accuracy === null);
  check("first paper is the hardest", signal.papers[0].id === "p-hard");

  const items = rankLocally(signal, {}, NOW);

  check("one card for a brand-new account", items.length === 1, `${items.length}`);
  check("it is a start card", items[0]?.kind === "start");
  check(
    "it points at a section of the hardest paper",
    items[0]?.href === "/practice/p-hard/reading",
    items[0]?.href
  );
  check(
    "it carries its evidence",
    items[0]?.evidence.total === 10,
    JSON.stringify(items[0]?.evidence)
  );
}

console.log("\nrecommend: unfinished work");

{
  const attempts = [
    attempt({ paperId: "p-hard", layout: HARD_LAYOUT, correct: 16 }),
  ];

  const progress = stats({
    "p-hard": {
      total: 20,
      answered: 20,
      sections: [
        { id: "reading", total: 10, answered: 10 },
        { id: "listening", total: 10, answered: 10 },
      ],
    },
  });

  const signal = buildSignal(PAPERS, attempts, progress, 0, NOW);
  const items = rankLocally(signal, {}, NOW);

  check("something is recommended", items.length > 0);
  check(
    "weak sections become drills",
    items.some((item) => item.kind === "drill"),
    items.map((item) => item.kind).join(",")
  );

  const drill = items.find((item) => item.kind === "drill");

  check(
    "the reason states the measured accuracy",
    drill.reason.includes("60%"),
    drill?.reason
  );
  check(
    "the drill is ordered above an unseen part",
    items[0].kind !== "unseen",
    items.map((item) => `${item.kind}:${item.score}`).join(" ")
  );
}

{
  // Answered but never checked: the productive step is the check, not more work.
  const progress = stats({
    "p-hard": {
      total: 20,
      answered: 6,
      sections: [
        { id: "reading", total: 10, answered: 6 },
        { id: "listening", total: 10, answered: 0 },
      ],
    },
  });

  const signal = buildSignal(PAPERS, [], progress, 0, NOW);
  const items = rankLocally(signal, {}, NOW);

  check(
    "unchecked answered work is a resume card",
    items.some((item) => item.kind === "resume"),
    items.map((item) => item.kind).join(",")
  );

  const resume = items.find((item) => item.kind === "resume");

  check(
    "resume outranks unseen",
    items.indexOf(resume) <
      items.findIndex((item) => item.kind === "unseen"),
    items.map((item) => `${item.kind}:${item.score}`).join(" ")
  );
}

console.log("\nrecommend: stretch");

{
  const attempts = [
    attempt({ paperId: "p-hard", layout: HARD_LAYOUT, correct: 18 }),
  ];

  const progress = stats({
    "p-hard": {
      total: 20,
      answered: 20,
      sections: [
        { id: "reading", total: 10, answered: 10 },
        { id: "listening", total: 10, answered: 10 },
      ],
    },
  });

  const signal = buildSignal(PAPERS, attempts, progress, 0, NOW);
  const items = rankLocally(signal, {}, NOW);

  check(
    "high accuracy offers a timed full paper",
    items.some((item) => item.kind === "stretch"),
    items.map((item) => item.kind).join(",")
  );

  const stretch = items.find((item) => item.kind === "stretch");

  check(
    "the stretch card links to the paper route",
    stretch.href.startsWith("/paper/"),
    stretch?.href
  );
  check(
    "a paper already sat as a mock is not suggested again",
    stretch.id !== "p-hard:mock",
    stretch?.id
  );
  check(
    "the stretch title names the variant, not the shared paper title",
    stretch.title.startsWith("Пробник") &&
      stretch.title.includes("7-8") &&
      stretch.title.includes("2025"),
    stretch?.title
  );
}

{
  // Every paper file prints the same title ("Муниципальный этап ВсОШ"), so the
  // title string alone cannot tell two stretch cards apart. Level and year can.
  const sameTitle = [
    { ...paper("p-a", "10-11", [{ id: "reading", title: "Reading", total: 10 }]), title: "Муниципальный этап ВсОШ" },
    { ...paper("p-b", "7-8", [{ id: "reading", title: "Reading", total: 10 }]), title: "Муниципальный этап ВсОШ" },
  ];

  const signal = buildSignal(
    sameTitle,
    [
      attempt({
        paperId: "p-a",
        scope: "practice",
        sectionId: "reading",
        layout: [{ id: "reading", count: 10 }],
        correct: 10,
      }),
      attempt({
        id: "a2",
        paperId: "p-a",
        scope: "practice",
        sectionId: "reading",
        layout: [{ id: "reading", count: 10 }],
        correct: 10,
        finishedAt: NOW - 86_400_000,
      }),
    ],
    stats({}),
    0,
    NOW
  );
  const titles = rankLocally(signal, {}, NOW)
    .filter((item) => item.kind === "stretch")
    .map((item) => item.title);

  check("stretch cards exist for both papers", titles.length === 2, titles.join(" | "));
  check(
    "stretch titles are distinct when paper titles collide",
    new Set(titles).size === titles.length,
    titles.join(" | ")
  );
}

{
  // Below the confidence floor: no timed paper on a handful of answers.
  const attempts = [attempt({ paperId: "p-hard", layout: HARD_LAYOUT, correct: 8 })];

  const signal = buildSignal(PAPERS, attempts, stats({}), 0, NOW);
  const items = rankLocally(signal, {}, NOW);

  check(
    "low accuracy never suggests the clock",
    items.every((item) => item.kind !== "stretch"),
    items.map((item) => item.kind).join(",")
  );
}

console.log("\nrecommend: dismissals");

{
  const signal = buildSignal(PAPERS, [], stats({}), 0, NOW);
  const base = rankLocally(signal, {}, NOW);

  const hidden = rankLocally(signal, { [base[0].id]: NOW }, NOW);

  check("a fresh dismissal hides the card", hidden.length === base.length - 1);

  const expired = rankLocally(
    signal,
    { [base[0].id]: NOW - DISMISS_MS - 1 },
    NOW
  );

  check("a dismissal expires after a week", expired.length === base.length);
}

console.log("\nrecommend: remote re-rank safety");

{
  const signal = buildSignal(PAPERS, [], stats({}), 0, NOW);
  const candidates = rankLocally(signal, {}, NOW);

  const reordered = applyRemoteScores(candidates, [
    { id: "made-up-card", score: 1 },
    { id: candidates[0].id, score: 0.1 },
  ]);

  check(
    "an invented id adds nothing",
    reordered.length === candidates.length,
    `${reordered.length}`
  );
  check(
    "an invented id changes no href",
    reordered.every((item) => item.href.startsWith("/")),
    reordered.map((item) => item.href).join(",")
  );
  check(
    "the model's score is applied to a real card",
    reordered[reordered.length - 1].id === candidates[0].id,
    reordered.map((item) => item.score).join(",")
  );

  const clamped = applyRemoteScores(candidates, [
    { id: candidates[0].id, score: 99 },
  ]);

  check(
    "scores are clamped to 0..1",
    clamped[0].score <= 1,
    String(clamped[0].score)
  );

  const garbage = applyRemoteScores(candidates, [
    { id: candidates[0].id, score: "high" },
    null,
    { score: 0.5 },
  ]);

  check(
    "garbage scores leave the order alone",
    garbage[0].id === candidates[0].id,
    garbage.map((item) => item.score).join(",")
  );
}

console.log("\nrecommend: signal hygiene");

{
  const attempts = [attempt({ paperId: "p-hard", layout: HARD_LAYOUT, correct: 16 })];
  const signal = buildSignal(PAPERS, attempts, stats({}), 5, NOW);
  const row = featureRow(signal);
  const serialised = JSON.stringify(row);

  check("feature row has no answer text", !serialised.includes('"given"'));
  check("feature row has no username", !serialised.includes("user"));
  check(
    "feature row splits accuracy per section",
    row.sections.find((s) => s.section === "reading")?.accuracy === 1 &&
      row.sections.find((s) => s.section === "listening")?.accuracy === 0.6,
    JSON.stringify(row.sections)
  );
  check("focus minutes survive", row.focusMinutes === 5);

  const graded = signal.papers
    .flatMap((p) => p.sections)
    .reduce((sum, section) => sum + section.graded, 0);

  check("graded totals aggregate", graded === 20, String(graded));
}

{
  // Writing has no key and must not dilute a section's accuracy.
  const writingPaper = paper("p-writing", "9", [
    { id: "writing", title: "Writing", total: 2 },
  ]);

  const row = {
    ...attempt({ paperId: "p-writing", layout: [{ id: "writing", count: 2 }] }),
    results: [
      { id: "1.1", correct: null, given: "essay" },
      { id: "1.2", correct: null, given: "essay" },
    ],
  };

  const signal = buildSignal([writingPaper], [row], stats({}), 0, NOW);
  const section = signal.papers[0].sections[0];

  check(
    "ungradeable answers leave accuracy null, not zero",
    section.accuracy === null,
    String(section.accuracy)
  );
  check("the run still counts as evidence", section.runs === 1);
}

{
  // Legacy ids: history written before a rename must still feed the paper.
  const renamed = { ...paper("p-new", "9", [{ id: "reading", title: "Reading", total: 4 }]), legacyIds: ["p-old"] };

  const signal = buildSignal(
    [renamed],
    [
      attempt({
        paperId: "p-old",
        layout: [{ id: "reading", count: 4 }],
        correct: 4,
      }),
    ],
    stats({}),
    0,
    NOW
  );

  check(
    "a legacy paper id is folded onto the current row",
    signal.papers[0].sections[0].graded === 4,
    String(signal.papers[0].sections[0].graded)
  );
}

console.log(`\n${pass} passed, ${fail} failed\n`);

if (fail > 0) process.exit(1);
