/**
 * Unit tests for the student trajectory aggregation.
 *
 *   node --import ./scripts/ts-resolve.mjs scripts/test-trajectory.mjs
 *
 * The screen promises a few things that are easy to break silently: the line
 * must be chronological, mock and practice must not be merged, repeated
 * section ids across papers must be split by the stored layout, and the streak
 * must stop at a gap. These pin those facts against fixed fixtures.
 */
import {
  buildDays,
  buildPoints,
  buildSections,
  buildTrajectory,
} from "../src/lib/trajectory.ts";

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

/** Local noon, so a timezone offset can never push a fixture into another day. */
function localDay(year, month, day, hour = 12) {
  return new Date(year, month - 1, day, hour).getTime();
}

function attempt(overrides) {
  return {
    id: "a",
    paperId: "municipal-2026-10-11",
    scope: "mock",
    label: "Пробник",
    startedAt: 0,
    finishedAt: 0,
    spentSec: 600,
    graded: 10,
    correct: 5,
    answered: 10,
    total: 10,
    xp: 0,
    results: [],
    ...overrides,
  };
}

const NOW = localDay(2026, 12, 20);

/* ------------------------------------------------------------- points */

const points = buildPoints([
  attempt({
    id: "late",
    finishedAt: localDay(2026, 12, 18),
    graded: 10,
    correct: 8,
  }),
  attempt({
    id: "early",
    finishedAt: localDay(2026, 12, 10),
    scope: "practice",
    sectionId: "reading",
    graded: 4,
    correct: 2,
  }),
  attempt({
    id: "empty",
    finishedAt: localDay(2026, 12, 15),
    graded: 0,
    correct: 0,
  }),
]);

check("points are chronological", points[0].id === "early" && points[1].id === "late");
check("ungraded attempts are not plotted", points.length === 2);
check("percent rounds from correct/graded", points[1].percent === 80);
check("practice points keep their scope", points[0].scope === "practice");

/* ---------------------------------------------------------- sections */

const sections = buildSections([
  attempt({
    id: "mock-1",
    layout: [
      { id: "reading", count: 2 },
      { id: "listening", count: 2 },
    ],
    results: [
      { id: "1.1", correct: true, given: "A" },
      { id: "1.2", correct: false, given: "B" },
      { id: "1.1", correct: true, given: "TRUE" },
      { id: "1.2", correct: true, given: "FALSE" },
    ],
  }),
  attempt({
    id: "practice-1",
    scope: "practice",
    sectionId: "reading",
    results: [
      { id: "1.1", correct: true, given: "C" },
      { id: "1.2", correct: true, given: "D" },
    ],
  }),
]);

const reading = sections.find((row) => row.id === "reading");
const listening = sections.find((row) => row.id === "listening");

check("layout splits repeated ids by section", reading?.graded === 4 && listening?.graded === 2);
check("reading accuracy pools mock and practice", reading?.correct === 3 && reading?.percent === 75);
check("section labels are localised", listening?.label === "Аудирование");
check("sections follow paper order", sections[0].id === "listening");

/* -------------------------------------------------------------- days */

const days = buildDays(
  [
    attempt({
      id: "today-1",
      finishedAt: localDay(2026, 12, 20, 10),
      spentSec: 1800,
      graded: 10,
      correct: 7,
    }),
    attempt({
      id: "old",
      finishedAt: localDay(2026, 11, 1),
      spentSec: 600,
      graded: 5,
      correct: 5,
    }),
  ],
  [{ minutes: 25, at: localDay(2026, 12, 20, 11) }],
  NOW,
  14
);

check("window has the requested number of days", days.length === 14);
check("window starts 13 days ago", days[0].key === "2026-12-07");
check("window ends today", days[13].key === "2026-12-20");
check("today's task minutes come from spentSec", days[13].taskMinutes === 30);
check("today's focus minutes come from sessions", days[13].focusMinutes === 25);
check("attempts outside the window are ignored", days.every((day) => day.attempts <= 1));

/* ---------------------------------------------------------- full view */

const trajectory = buildTrajectory(
  [
    attempt({
      id: "d-1",
      scope: "mock",
      finishedAt: localDay(2026, 12, 18),
      graded: 10,
      correct: 6,
      spentSec: 3600,
    }),
    attempt({
      id: "d-2",
      scope: "mock",
      finishedAt: localDay(2026, 12, 19),
      graded: 10,
      correct: 9,
      spentSec: 3600,
    }),
    attempt({
      id: "p-1",
      scope: "practice",
      sectionId: "use-of-english",
      finishedAt: localDay(2026, 12, 20),
      graded: 5,
      correct: 2,
      spentSec: 600,
    }),
  ],
  [{ minutes: 25, at: localDay(2026, 12, 20, 9) }],
  NOW,
  14
);

check("attempt totals split by scope", trajectory.summary.attempts === 3);
check("mock count", trajectory.summary.mockAttempts === 2);
check("practice count", trajectory.summary.practiceAttempts === 1);
check("average pools all graded answers", trajectory.summary.averageAccuracy === Math.round((17 / 25) * 100));
check("best mock is the highest mock", trajectory.summary.bestMock === 90);
check("active days count distinct days", trajectory.summary.activeDays === 3);
check("streak counts back from today", trajectory.summary.streak === 3);
check("task minutes total", trajectory.summary.taskMinutes === 130);
check("focus minutes total", trajectory.summary.focusMinutes === 25);

const gapped = buildTrajectory(
  [
    attempt({ id: "gap-1", finishedAt: localDay(2026, 12, 20) }),
    attempt({ id: "gap-2", finishedAt: localDay(2026, 12, 18) }),
  ],
  [],
  NOW
);

check("a missed day breaks the streak", gapped.summary.streak === 1);
check("yesterday counts when today is empty", buildTrajectory(
  [attempt({ id: "y-1", finishedAt: localDay(2026, 12, 19) })],
  [],
  NOW
).summary.streak === 1);

const empty = buildTrajectory([], [], NOW);

check("empty history has null averages", empty.summary.averageAccuracy === null && empty.summary.bestMock === null);
check("empty history still returns a full window", empty.days.length === 14);
check("empty history has no points", empty.points.length === 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
