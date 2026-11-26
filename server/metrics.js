/**
 * Product metrics, computed once for both API implementations.
 *
 * `server/index.js` (SQLite) and `server/vercel/app.js` (Postgres) collect the
 * same three lists and hand them to `buildMetrics()`. Aggregation therefore
 * exists in exactly one place: if the two deployments disagreed about what "a
 * checked run" is, the dashboard would show two different products.
 *
 * What is measured, and what is deliberately not:
 *
 *   - **Only outcome events.** The unit is a *checked run* — a mock or a
 *     section drill that reached the answer key. Time on site, scroll depth and
 *     session length are not collected at all. The product's orientation is
 *     productivity over attention, so a metric that would reward keeping a
 *     student on the page has no business here.
 *   - **Reach, not raw hits.** "Views per material" at beta scale (dozens of
 *     accounts) is noise: the same person reloading a paper five times says
 *     nothing about the paper. What the panel reports is how many *distinct
 *     accounts* opened each material, which is the number an author can act on.
 *   - **Nothing per-student leaves this module.** It returns aggregates only;
 *     no answers, no usernames, no ids of individuals. The admin route already
 *     refuses to hand out answers, and the metrics must not become a side door.
 *
 * Weeks are calendar weeks starting Monday 00:00 UTC. UTC is the only zone both
 * a developer's laptop and a Function instance agree on, and publishing the
 * basis keeps "this week" from being a different seven days per viewer.
 */

export const DAY_MS = 86_400_000;
export const WEEK_MS = 7 * DAY_MS;

/** Monday 00:00 UTC of the week containing `ts`. */
export function weekStart(ts) {
  const date = new Date(ts);
  const midnight = Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate()
  );

  // getUTCDay: 0 = Sunday. Shift so Monday is 0 and Sunday is 6.
  const sinceMonday = (new Date(midnight).getUTCDay() + 6) % 7;

  return midnight - sinceMonday * DAY_MS;
}

/**
 * Metrics that need a survey instrument we have deliberately not built.
 *
 * They are returned as explicit "unavailable" facts rather than omitted or
 * guessed: an NPS number derived from behaviour would be a fabrication, and a
 * dashboard that silently drops a metric reads as if it were never intended.
 * The copy lives in the UI; the API only names the reason.
 */
const DEFERRED = {
  nps: { available: false, reason: "needs-poll" },
  feedback: { available: false, reason: "needs-poll" },
};

function round1(value) {
  return Math.round(value * 10) / 10;
}

function round3(value) {
  return Math.round(value * 1000) / 1000;
}

/** A run counts only if it carries a plausible finish time. */
function usableFinish(attempt, now) {
  const at = attempt?.finishedAt;

  if (typeof at !== "number" || !Number.isFinite(at) || at <= 0) return null;

  // A client clock a little ahead must not create a future week; more than a
  // day ahead is a broken row, not a real run.
  if (at > now + DAY_MS) return null;

  return at;
}

/**
 * @param {object} input
 * @param {string[]} input.accounts        every account key in the deployment
 * @param {Array<{key: string, slot: string}>} input.opens
 *        one entry per saved progress row; the slot is the raw storage id
 *        (`<paperId>` for a mock, `practice-<paperId>-<sectionId>` for a drill)
 * @param {Array<{key: string, attempts: unknown[]}>} input.attempts
 *        the `attempts` note slot of each account
 * @param {number} [input.now]
 * @param {number} [input.weeks]
 */
export function buildMetrics({
  accounts = [],
  opens = [],
  attempts = [],
  now = Date.now(),
  weeks = 4,
} = {}) {
  const span = Math.max(1, Math.floor(weeks));

  const current = weekStart(now);
  const starts = [];

  for (let index = span - 1; index >= 0; index -= 1) {
    starts.push(current - index * WEEK_MS);
  }

  const earliest = starts[0];

  /** weekStart → set of account keys with a checked run that week. */
  const activeByWeek = new Map(starts.map((start) => [start, new Set()]));
  /** weekStart → number of checked runs that week. */
  const runsByWeek = new Map(starts.map((start) => [start, 0]));

  /** slot → distinct accounts that saved progress for it. */
  const openedBySlot = new Map();
  /** `${paperId}|${scope}|${sectionId}` → aggregate. */
  const checkedByMaterial = new Map();

  const accountSet = new Set(accounts.filter((key) => typeof key === "string"));
  const withRun = new Set();

  let runs = 0;

  for (const row of opens) {
    if (!row || typeof row.key !== "string" || typeof row.slot !== "string") {
      continue;
    }

    // Rows are keyed by an account that must exist. A stray key would push the
    // funnel's stages above its own denominator, so an unknown one is dropped
    // rather than counted.
    if (!accountSet.has(row.key)) continue;

    let set = openedBySlot.get(row.slot);

    if (!set) {
      set = new Set();
      openedBySlot.set(row.slot, set);
    }

    set.add(row.key);
  }

  for (const row of attempts) {
    if (!row || typeof row.key !== "string" || !Array.isArray(row.attempts)) {
      continue;
    }

    if (!accountSet.has(row.key)) continue;

    for (const attempt of row.attempts) {
      const at = usableFinish(attempt, now);

      if (at === null) continue;

      runs += 1;
      withRun.add(row.key);

      if (at >= earliest) {
        const bucket = weekStart(Math.min(at, now));
        const set = activeByWeek.get(bucket);

        if (set) {
          set.add(row.key);
          runsByWeek.set(bucket, runsByWeek.get(bucket) + 1);
        }
      }

      const paperId = typeof attempt.paperId === "string" ? attempt.paperId : "";

      if (!paperId) continue;

      const scope = attempt.scope === "practice" ? "practice" : "mock";
      const sectionId =
        scope === "practice" && typeof attempt.sectionId === "string"
          ? attempt.sectionId
          : undefined;

      const id = `${paperId}|${scope}|${sectionId ?? ""}`;

      let entry = checkedByMaterial.get(id);

      if (!entry) {
        entry = {
          paperId,
          scope,
          ...(sectionId ? { sectionId } : {}),
          accounts: new Set(),
          runs: 0,
        };

        checkedByMaterial.set(id, entry);
      }

      entry.accounts.add(row.key);
      entry.runs += 1;
    }
  }

  const weekly = starts.map((start) => {
    const activeAccounts = activeByWeek.get(start).size;
    const weekRuns = runsByWeek.get(start);

    return {
      weekStart: start,
      activeAccounts,
      runs: weekRuns,
      perAccount: activeAccounts ? round1(weekRuns / activeAccounts) : 0,
    };
  });

  /**
   * Return rate: of the accounts that checked a run in week W, how many also
   * checked one in W+1.
   *
   * Rolling rather than first-touch cohorts on purpose. The attempt note is
   * capped client-side (ten mocks, twenty drills), so an earlier run can fall
   * off the end; "first ever run" would silently move. Week-over-week activity
   * only needs the recent rows that are still there.
   */
  const retention = [];

  for (let index = 0; index + 1 < weekly.length; index += 1) {
    const here = activeByWeek.get(starts[index]);
    const next = activeByWeek.get(starts[index + 1]);

    let returned = 0;

    for (const key of here) {
      if (next.has(key)) returned += 1;
    }

    retention.push({
      weekStart: starts[index],
      activeAccounts: here.size,
      returned,
      rate: here.size ? round3(returned / here.size) : null,
    });
  }

  const checks = [...checkedByMaterial.values()]
    .map(({ accounts: set, ...rest }) => ({ ...rest, accounts: set.size }))
    .sort(
      (a, b) =>
        b.accounts - a.accounts ||
        a.paperId.localeCompare(b.paperId) ||
        a.scope.localeCompare(b.scope)
    );

  const total = accountSet.size;
  const withOpen = new Set(
    [...openedBySlot.values()].flatMap((set) => [...set])
  ).size;

  /**
   * North Star: checked runs per active account per week.
   *
   * Chosen over "time spent" and over "materials opened" because it is the
   * first number that can only rise when a student finishes real work and sees
   * the key. Opening a paper or idling on it does not move it; a drill or a
   * mock that reaches the check does. The current week is excluded from the
   * average — a Monday morning would otherwise report a collapse that is only
   * the calendar.
   */
  const complete = weekly.slice(0, -1);

  const completeRuns = complete.reduce((sum, week) => sum + week.runs, 0);

  // No runs and no North Star: reporting "0.0" would look like a measurement of
  // a quiet week, when in fact nobody did anything at all. The UI prints "—".
  const northStarValue =
    complete.length && completeRuns > 0
      ? round1(
          complete.reduce((sum, week) => sum + week.perAccount, 0) /
            complete.length
        )
      : null;

  return {
    generatedAt: now,
    weeks: span,

    // "Materials" are the graded runs — papers and sections. Curated outbound
    // links are deliberately not counted (see the header).
    totals: {
      accounts: total,
      /*
       * `runs` is what survived in each account's attempt slot, not a lifetime
       * counter: the client keeps ten mocks and twenty drills, so a very heavy
       * user loses their oldest rows. At beta volume that is four-plus weeks of
       * history; the weekly series is the number to read, and it is complete
       * for the window whenever the slot was not full.
       */
      runs,
      withRun: withRun.size,
    },

    funnel: {
      accounts: total,
      opened: withOpen,
      checked: withRun.size,
      /** Share of accounts that ever reached the answer key. */
      activation: total ? round3(withRun.size / total) : null,
    },

    northStar: {
      value: northStarValue,
      unit: "checked runs / active account / week",
      basis: complete.map((week) => week.weekStart),
    },

    weekly,
    retention,
    materials: {
      opens: [...openedBySlot]
        .map(([slot, set]) => ({ slot, accounts: set.size }))
        .sort((a, b) => b.accounts - a.accounts || a.slot.localeCompare(b.slot)),
      checks,
    },
    deferred: DEFERRED,
  };
}
