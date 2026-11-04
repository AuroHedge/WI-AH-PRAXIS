/**
 * Prints the parsed shape of every paper so the content can be checked without
 * clicking through the UI: the steps a section makes, and for each step the
 * text the renderers will actually show.
 *
 *   node scripts/dump-papers.mjs            # all papers
 *   node scripts/dump-papers.mjs 9          # only papers whose level has "9"
 */
import { createServer } from "vite";

const filter = process.argv[2] ?? "";

const server = await createServer({
  configFile: "vite.config.ts",
  server: { middlewareMode: true },
  appType: "custom",
  logLevel: "error",
});

try {
  const { papers } = await server.ssrLoadModule("/src/content/index.ts");
  const stepsModule = await server.ssrLoadModule("/src/lib/taskSteps.ts");
  const parse = await server.ssrLoadModule("/src/lib/taskParse.ts");

  for (const paper of papers) {
    if (filter && !paper.level.includes(filter)) continue;

    console.log(`\n=== ${paper.id} · ${paper.level} · ${paper.duration} min ===`);

    for (const section of paper.sections) {
      const steps = stepsModule.buildSteps(section);
      const graded = section.questions.filter((q) => q.type !== "none");

      console.log(
        `\n-- ${section.title} — ${steps.length} steps, ${graded.length} graded`
      );

      for (const step of steps) {
        const lead = step.questions[0];
        const label = `[${step.rangeLabel}] ${lead.title}`;
        const n = step.questions.length;

        console.log(`   ${label} (${n})`);

        if (lead.type === "none" || lead.type === "long") continue;

        // Show what each grouped renderer would derive from the markup.
        if (lead.context) {
          const first = lead.context.split("\n").find((line) => line.trim());
          console.log(`       context: ${first?.slice(0, 70)}`);
        }

        if (step.questions.every((q) => q.type === "truefalse")) {
          for (const row of parse.trueFalseRows(step.questions)) {
            console.log(
              `       ${parse.idNumber(row.question.id)}: ${row.statement.slice(0, 60)}`
            );
          }
        } else if (step.questions.every((q) => q.type === "multi")) {
          for (const q of step.questions) {
            const picked = q.correctAnswers
              .map((index) => "ABCDEFGH"[index] ?? index + 1)
              .join(", ");
            const stem = parse.numberedText(q.prompt, parse.idNumber(q.id));

            console.log(
              `       ${parse.idNumber(q.id)}: ${stem.slice(0, 50)} → ${picked} (${q.options.length} opts)`
            );
          }
        } else if (step.questions.every((q) => q.type === "mcq")) {
          const gapped = /\(\d+\)\s*_+/.test(step.questions[0].context ?? "");

          if (gapped) {
            console.log("       cloze-with-options: passage printed once");
          }

          for (const q of step.questions) {
            const stem = parse.numberedText(q.prompt, parse.idNumber(q.id));
            console.log(
              `       ${parse.idNumber(q.id)}: ${stem.slice(0, 50)} → ${
                "ABCD"[q.correctAnswer]
              } (${q.options.length} opts)`
            );
          }
        } else if (step.questions.every((q) => q.type === "short")) {
          const first = step.questions[0];

          if (first.format === "match") {
            const rows = parse.matchRows(step.questions);
            const bank = parse.bankOptions(
              step.questions[step.questions.length - 1].context
            );
            console.log(`       bank: ${bank.length} letters`);
            for (const row of rows) {
              console.log(`       ${row.number}: ${row.label.slice(0, 40)} = ${row.question.correctAnswer}`);
            }
          } else if (first.format === "table") {
            for (const row of parse.tableRows(step.questions)) {
              console.log(`       ${row.number}: ${row.label.slice(0, 50)} = ${row.question.correctAnswer}`);
            }
          } else if (/letter "V" as a tick/i.test(first.prompt ?? "")) {
            const rows = parse.correctionRows(step.questions);
            const examples = parse.correctionExamples(first.prompt);
            console.log(
              `       rows: ${rows.length}, examples: ${examples.length}, first: ${rows[0]?.text.slice(0, 40)}`
            );
          } else if (/complete the second sentence/i.test(first.prompt ?? "")) {
            const rows = parse.transformationRows(step.questions);
            const example = parse.transformationExample(first.prompt);
            console.log(`       rows: ${rows.length}, example: ${example ? "yes" : "NO"}`);
            for (const row of rows) {
              console.log(
                `       ${row.number}: [${row.cue}] ${row.target.slice(0, 34)} → ${row.question.correctAnswer}`
              );
            }
          } else {
            const task = parse.wordFormationTask(step.questions);
            console.log(
              `       gaps: ${task.gaps.length}, example: ${
                task.example ? task.example.answer : "none"
              }, title: ${task.title ?? "none"}, passage: ${task.passage.slice(0, 60).replace(/\n/g, " ⏎ ")}`
            );
            console.log(
              `       cues: ${task.gaps.map((g) => g.cue || "·").join(" ")}`
            );
            console.log(
              `       keys: ${step.questions.map((q) => q.correctAnswer).join(" ")}`
            );
          }
        }
      }
    }
  }
} finally {
  await server.close();
}
