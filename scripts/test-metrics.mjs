/**
 * Unit tests for `server/metrics.js`.
 *
 *   node scripts/test-metrics.mjs
 *
 * The module is pure, so these pin the definitions rather than the plumbing:
 * what counts as a run, which week a run lands in, how retention is paired, and
 * that a fabricated metric is never produced. A wrong number here would be
 * worse than a missing one, because the dashboard exists to be trusted.
 */
import { buildMetrics, weekStart, WEEK_MS } from "../server/metrics.js";

let pass = 0;
let fail = 0;

function check(name, condition, detail = "") {
  if (condition) {
    pass += 1;
    console.log(`  ok    ${name}`);
  } else {
    fail += 1;
    console.log(`  FAIL  ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

/** Thursday 12:00 UTC, a fixed instant so week maths is checkable by hand. */
const NOW = Date.UTC(2026, 10, 26, 12, 0, 0);

const A = (over) => ({
  id: "x",
  paperId: "municipal-2025-9",
  scope: "mock",
  finishedAt: NOW,
  ...over,
});

console.log("\nmetrics");

/* ------------------------------------------------------------ week start */

{
  // 2026-11-26 is a Thursday; its Monday is 2026-11-23.
  const monday = weekStart(NOW);

  check(
    "weekStart lands on Monday 00:00 UTC",
    new Date(monday).toISOString() === "2026-11-23T00:00:00.000Z",
    new Date(monday).toISOString()
  );

  // Sunday belongs to the week that began six days earlier, not the next one.
  const sunday = Date.UTC(2026, 10, 29, 23, 59, 0);

  check(
    "Sunday night belongs to the week that started on Monday",
    weekStart(sunday) === monday,
    new Date(weekStart(sunday)).toISOString()
  );

  check(
    "a week later is exactly WEEK_MS away",
    weekStart(NOW + WEEK_MS) === weekStart(NOW) + WEEK_MS
  );
}

/* --------------------------------------------------------------- empty */

{
  const m = buildMetrics({ accounts: ["a", "b"], opens: [], attempts: [], now: NOW });

  check("empty: counts accounts", m.totals.accounts === 2);
  check("empty: zero runs", m.totals.runs === 0);
  check("empty: no activation", m.funnel.activation === 0);
  check("empty: no north star rather than 0", m.northStar.value === null);
  check("empty: default window is four weeks", m.weekly.length === 4);
  check("empty: retention rows cover the completed weeks", m.retention.length === 3);
  check(
    "empty: retention rate is null, not zero",
    m.retention.every((row) => row.rate === null)
  );
  check("empty: deferred NPS is not a number", m.deferred.nps.available === false);
}

/* ---------------------------------------------------------------- counts */

{
  const m = buildMetrics({
    accounts: ["a", "b", "c"],
    opens: [
      { key: "a", slot: "municipal-2025-9" },
      { key: "a", slot: "municipal-2025-9" }, // same account, same slot
      { key: "b", slot: "practice-municipal-2025-9-reading" },
      { key: "ghost", slot: "municipal-2025-9" }, // not a known account
    ],
    attempts: [
      {
        key: "a",
        attempts: [
          A({ scope: "practice", sectionId: "reading" }),
          A({}),
        ],
      },
    ],
    now: NOW,
  });

  check("runs counted per attempt", m.totals.runs === 2);
  check("distinct accounts with a run", m.totals.withRun === 1);
  check(
    "a row from an unknown account is ignored",
    m.funnel.opened === 2,
    String(m.funnel.opened)
  );
  check(
    "funnel shares the account denominator",
    m.funnel.activation === Math.round((1 / 3) * 1000) / 1000
  );
  check(
    "material opens report distinct accounts",
    m.materials.opens.find((row) => row.slot === "municipal-2025-9")?.accounts === 1
  );
  check(
    "practice and mock are separate materials",
    m.materials.checks.length === 2,
    JSON.stringify(m.materials.checks)
  );
  check(
    "an unknown account still counts as an open, not as an account",
    m.totals.accounts === 3
  );
}

/* ------------------------------------------------------- broken/odd rows */

{
  const m = buildMetrics({
    accounts: ["a"],
    opens: [{ key: "a", slot: "municipal-2025-9" }],
    attempts: [
      {
        key: "a",
        attempts: [
          A({ finishedAt: undefined }),
          A({ finishedAt: 0 }),
          A({ finishedAt: "nope" }),
          A({ finishedAt: NOW + 10 * 86_400_000 }), // far future
          A({ paperId: undefined }),
        ],
      },
    ],
    now: NOW,
  });

  check("rows without a finish time are ignored", m.totals.runs === 1);
  check(
    "an attempt without a paper id still counts as a run",
    m.totals.runs === 1,
    String(m.totals.runs)
  );
  check("no material row for a paper-less run", m.materials.checks.length === 0);
}

/* ---------------------------------------------------------- weeks + series */

{
  const lastWeek = NOW - WEEK_MS;
  const twoWeeks = NOW - 2 * WEEK_MS;

  const m = buildMetrics({
    accounts: ["a", "b"],
    opens: [],
    attempts: [
      {
        key: "a",
        attempts: [
          A({ finishedAt: NOW }),
          A({ finishedAt: NOW }),
          A({ finishedAt: twoWeeks }),
        ],
      },
      { key: "b", attempts: [A({ finishedAt: lastWeek })] },
    ],
    now: NOW,
    weeks: 3,
  });

    check("three weekly buckets", m.weekly.length === 3);
  check("oldest bucket has one run", m.weekly[0].runs === 1);
  check("middle bucket has one run", m.weekly[1].runs === 1);
  check("current bucket has two runs", m.weekly[2].runs === 2);
  check("active accounts per bucket", m.weekly[2].activeAccounts === 1);
  check(
    "per-account figure divides runs by active accounts",
    m.weekly[2].perAccount === 2
  );
  check(
    "north star averages completed weeks only",
    m.northStar.value === 1, // weeks 0 and 1 are 1 run / 1 account each
    String(m.northStar.value)
  );
  check(
    "north star basis excludes the current week",
    m.northStar.basis.length === 2
  );
}

/* -------------------------------------------------------------- retention */

{
  const m = buildMetrics({
    accounts: ["a", "b", "c"],
    opens: [],
    attempts: [
      // a and b ran last week; only a runs again this week.
      { key: "a", attempts: [A({ finishedAt: NOW - WEEK_MS }), A({ finishedAt: NOW })] },
      { key: "b", attempts: [A({ finishedAt: NOW - WEEK_MS })] },
      // c only ran this week — not in the cohort.
      { key: "c", attempts: [A({ finishedAt: NOW })] },
    ],
    now: NOW,
    weeks: 2,
  });

  const row = m.retention[0];

  check("one retention row for two weeks", m.retention.length === 1);
  check("cohort is last week's active accounts", row.activeAccounts === 2);
  check("one account returned", row.returned === 1);
  check("rate is returned / cohort", row.rate === 0.5);
}

/* --------------------------------------------------- runs falling off a cap */

{
  // The client keeps only recent attempts; an account whose rows all fell off
  // must not appear at all, rather than appearing with a phantom week.
  const m = buildMetrics({
    accounts: ["a", "b"],
    opens: [{ key: "b", slot: "municipal-2025-9" }],
    attempts: [],
    now: NOW,
  });

  check(
    "an account whose rows all fell off does not appear as active",
    m.weekly.every((week) => week.activeAccounts === 0)
  );
  check("funnel still shows the open", m.funnel.opened === 1);
}

/* --------------------------------------------------- recommendation loop */

{
  const m = buildMetrics({
    accounts: ["a", "b"],
    now: NOW,
    feedback: [
      {
        key: "a",
        events: [
          { id: "p:reading", kind: "drill", verdict: "useful", at: NOW, score: 0.7 },
          { id: "p:reading", kind: "drill", verdict: "not-useful", at: NOW - 1000, score: 0.7 },
          { id: "p:listening", kind: "unseen", verdict: "dismissed", at: NOW - 2000, score: 0.2 },
        ],
      },
      {
        key: "b",
        events: [
          { id: "p:mock", kind: "stretch", verdict: "useful", at: NOW - 3000, score: 0.9 },
        ],
      },
      // Not a real account: must not move the totals.
      {
        key: "ghost",
        events: [
          { id: "p:mock", kind: "stretch", verdict: "useful", at: NOW, score: 0.9 },
        ],
      },
    ],
  });

  const loop = m.recommendations;

  check("feedback: counts every verdict", loop.totals.events === 4, String(loop.totals.events));
  check("feedback: drops an unknown account", loop.totals.accounts === 2);
  check("feedback: useful total", loop.totals.useful === 2);
  check("feedback: not-useful total", loop.totals.notUseful === 1);
  check("feedback: dismissed total", loop.totals.dismissed === 1);
  check(
    "feedback: useful rate ignores dismissals",
    loop.totals.usefulRate === 0.667,
    String(loop.totals.usefulRate)
  );
  check("feedback: one row per kind", loop.byKind.length === 3);
  check(
    "feedback: a kind with a single vote reads 100%",
    loop.byKind.find((row) => row.kind === "stretch")?.useful === 1
  );
  check(
    "feedback: the survey metric stays deferred",
    m.deferred.nps.available === false
  );
  check(
    "feedback: the loop itself is no longer deferred",
    m.deferred.feedback === undefined
  );
}

{
  // Garbage must not crash the dashboard, and must not be counted.
  const m = buildMetrics({
    accounts: ["a"],
    now: NOW,
    feedback: [
      { key: "a", events: [{ verdict: "useful" }, { id: "x", kind: "drill", verdict: "maybe", at: NOW }, { id: "y", kind: "drill", verdict: "useful", at: NOW + 10 * 86_400_000 }] },
      { key: "a", events: "not-an-array" },
      { nope: true },
    ],
  });

  check("feedback: malformed events are skipped", m.recommendations.totals.events === 0);
  check("feedback: no votes means a null rate", m.recommendations.totals.usefulRate === null);
}

console.log(`\n${pass} passed, ${fail} failed\n`);

process.exit(fail === 0 ? 0 : 1);
