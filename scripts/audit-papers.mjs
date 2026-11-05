/**
 * Content integrity audit.
 *
 * Question ids are only unique *within* a section (every section numbers its
 * own tasks from 1.1), so this checks each section on its own and never
 * compares ids across sections. It also checks that the renderers can parse
 * every grouped task, that keys are in range, and that the declared point
 * totals agree with the number of gradeable items.
 *
 *   node scripts/audit-papers.mjs
 */
import { createServer } from "vite";
import fs from "node:fs";
import path from "node:path";

const server = await createServer({
  configFile: "vite.config.ts",
  server: { middlewareMode: true },
  appType: "custom",
  logLevel: "error",
});

let problems = 0;

/**
 * Every `<audiofile path>` and every `audioFile` must name a file that ships in
 * `public/listening/`. A missing recording is not a build error — the player
 * shows a calm "not added yet" card — so without this check a typo in a track
 * name would ship as an empty player and look like a content gap, not a bug.
 */
const audioRoot = path.join(process.cwd(), "public", "listening");

const audioExists = (id) => {
  const clean = String(id ?? "").trim().replace(/^\/+/, "");

  if (!clean) return false;

  const candidates = path.extname(clean)
    ? [clean]
    : [".mp3", ".m4a", ".wav", ".ogg", ".opus", ".aac", ".flac"].map(
        (ext) => `${clean}${ext}`
      );

  return candidates.some((candidate) => {
    const absolute = path.resolve(audioRoot, candidate);
    const relative = path.relative(audioRoot, absolute);

    if (relative.startsWith("..") || path.isAbsolute(relative)) return false;

    try {
      return fs.statSync(absolute).isFile();
    } catch {
      return false;
    }
  });
};

const fail = (message) => {
  problems += 1;
  console.log(`  !! ${message}`);
};

try {
  const { papers } = await server.ssrLoadModule("/src/content/index.ts");
  const stepsModule = await server.ssrLoadModule("/src/lib/taskSteps.ts");
  const parse = await server.ssrLoadModule("/src/lib/taskParse.ts");

  for (const paper of papers) {
    console.log(`\n=== ${paper.id} | ${paper.level} | ${paper.duration} min ===`);

    let minutes = 0;

    for (const section of paper.sections) {
      minutes += Number(/\((\d+)\s*min\)/i.exec(section.title)?.[1] ?? 0);

      const graded = section.questions.filter((q) => q.type !== "none");
      const intro = section.questions.find((q) => q.type === "none");
      const declared = Number(/up to (\d+) points/.exec(intro?.prompt ?? "")?.[1] ?? 0);

      console.log(
        `\n-- ${section.id}: ${graded.length} graded, declares ${declared}, ${section.questions.length} total`
      );

      // 1. ids unique inside the section
      const seen = new Set();
      for (const q of graded) {
        if (seen.has(q.id)) fail(`${section.id}: duplicate id ${q.id}`);
        seen.add(q.id);
      }

      // 2. declared points must cover every gradeable item. They can exceed the
      // item count: the 7–8 paper weights reading 9/10 at 2 and 3 points and
      // item 12 at 2, so `declared >= graded` is the real invariant.
      const handMarked = graded.every((q) => q.type === "long");
      if (!handMarked && declared < graded.length) {
        fail(`${section.id}: ${graded.length} graded but declares only ${declared} points`);
      }

      // 3. keys in range / options sane
      for (const q of graded) {
        if (q.type === "mcq") {
          if (!Number.isInteger(q.correctAnswer) || q.correctAnswer < 0 || q.correctAnswer >= q.options.length) {
            fail(`${q.id}: answer ${q.correctAnswer} out of range (${q.options.length} options)`);
          }
          const normalised = q.options.map((o) => o.trim().toLowerCase());
          if (new Set(normalised).size !== normalised.length) {
            fail(`${q.id}: duplicate option text`);
          }
          if (q.options.some((o) => !o.trim())) fail(`${q.id}: blank option`);
        }

        if (q.type === "multi") {
          if (new Set(q.correctAnswers).size !== q.correctAnswers.length) {
            fail(`${q.id}: duplicate correctAnswers`);
          }
          for (const a of q.correctAnswers) {
            if (a < 0 || a >= q.options.length) fail(`${q.id}: multi answer ${a} out of range`);
          }
        }

        if (q.type === "short" && !q.correctAnswer.trim()) {
          fail(`${q.id}: empty short key`);
        }
      }

      // 3b. every named recording must exist in public/listening
      for (const q of section.questions) {
        for (const match of String(q.prompt ?? "").matchAll(
          /<audiofile(?:\s+(.+?))?>/gi
        )) {
          const file = match[1]?.trim();

          // `<audiofile>` with no path is a deliberate empty slot.
          if (file && !audioExists(file)) {
            fail(`${q.id}: audio "${file}" is not in public/listening/`);
          }
        }
      }

      // 4. every grouped task is parseable by the renderer that will get it
      for (const step of stepsModule.buildSteps(section)) {
        const items = step.questions;
        const lead = items[0];

        if (items.length < 2) continue;

        if (items.every((q) => q.type === "truefalse")) {
          const rows = parse.trueFalseRows(items);
          for (const row of rows) {
            if (!row.statement.trim()) fail(`${section.id}: ${row.question.id} has no statement text`);
          }
        }

        if (items.every((q) => q.type === "mcq")) {
          for (const q of items) {
            const stem = parse.numberedText(q.prompt, parse.idNumber(q.id));
            const gapped = /\(\d+\)\s*_+/.test(lead.context ?? "");
            if (!stem.trim() && !gapped) fail(`${section.id}: ${q.id} has no stem`);
          }
        }

        if (items.every((q) => q.type === "short")) {
          if (lead.format === "match") {
            const rows = parse.matchRows(items);
            const bank = parse.bankOptions(items[items.length - 1]?.context);
            const letters = new Set(bank.map((o) => o.letter));

            if (bank.length === 0) fail(`${section.id}: matching bank did not parse`);

            // Gap-fill matching keeps its blanks in the passage, so a row
            // legitimately has no label of its own.
            const gapFill = /\(\d{1,2}\)\s*_{2,}/.test(lead.context ?? "");

            for (const row of rows) {
              if (!gapFill && !row.label.trim()) {
                fail(`${section.id}: match row ${row.number} has no label`);
              }
              if (!letters.has(row.question.correctAnswer)) {
                fail(`${section.id}: match ${row.number} key "${row.question.correctAnswer}" not in bank`);
              }
            }
            if (letters.size < rows.length) fail(`${section.id}: bank smaller than item count`);
          } else if (lead.format === "table") {
            const rows = parse.tableRows(items);
            for (const row of rows) {
              if (!row.label.trim()) fail(`${section.id}: table row ${row.number} has no label`);
            }
          } else if (/letter "V" as a tick/i.test(lead.prompt ?? "")) {
            const rows = parse.correctionRows(items);
            const examples = parse.correctionExamples(lead.prompt);
            if (rows.length !== items.length) {
              fail(`${section.id}: correction parsed ${rows.length}/${items.length} rows`);
            }
            if (examples.length !== 2) fail(`${section.id}: correction has ${examples.length} examples, expected 2`);
          } else if (/complete the second sentence/i.test(lead.prompt ?? "")) {
            const rows = parse.transformationRows(items);
            if (rows.length !== items.length) {
              fail(`${section.id}: transformations parsed ${rows.length}/${items.length} rows`);
            }
            if (!parse.transformationExample(lead.prompt)) fail(`${section.id}: no transformation example`);
            for (const row of rows) {
              const blanks = (row.target.match(/_{2,}/g) ?? []).length;
              const supplied = row.words ?? 0;
              if (supplied && blanks !== supplied) {
                fail(`${section.id}: ${row.number} prints ${blanks} blanks but says (${supplied} words)`);
              }
            }
          } else {
            const task = parse.wordFormationTask(items);
            if (task.gaps.length !== items.length) {
              fail(`${section.id}: word formation has ${task.gaps.length}/${items.length} gaps`);
            }
            if (new Set(task.gaps.map((g) => g.number)).size !== task.gaps.length) {
              fail(`${section.id}: duplicate gap numbers`);
            }
            const inPassage = (parse.splitGaps(task.passage) ?? []).filter((p) => p.kind === "gap");
            if (inPassage.length !== task.gaps.length) {
              fail(`${section.id}: passage has ${inPassage.length} gaps, ${task.gaps.length} answer fields`);
            }
          }
        }
      }
    }

    if (minutes !== paper.duration) {
      fail(`section minutes ${minutes} != paper.duration ${paper.duration}`);
    }
  }
} finally {
  await server.close();
}

console.log(problems === 0 ? "\nOK — no content problems found." : `\n${problems} problem(s).`);
process.exitCode = problems === 0 ? 0 : 1;
