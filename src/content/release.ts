/**
 * Release metadata.
 *
 * One place, because the banner, the settings screen and the docs all quote the
 * same strings. Bumping a release means editing this file and nothing else.
 *
 * ── how the name and the number are chosen ───────────────────────────────
 *
 * While the product is in beta the number is `0.minor`, so only the second part
 * moves. That is the normal semver reading of a 0.x line: nothing is frozen
 * yet, so every change is "minor" by definition, and claiming a major bump
 * would promise a stability the beta does not have. When the paper content and
 * the ladder are both settled, the next release becomes `1.0` and from then on:
 *
 *   major — the ladder's arithmetic changed in a way that moves an existing
 *           account's level, or a stored key became incompatible without a
 *           migration. A major bump is a promise that nobody is silently
 *           demoted.
 *   minor — anything a returning student can see or do differently: a new
 *           screen, a reworked flow, a new award rule.
 *
 * The name is a separate, human label chosen per release line — one word, read
 * as a codename rather than a feature list. It is not derived from the number,
 * because the two answer different questions: the number says how compatible a
 * release is, the name makes it easy to talk about ("the Aurora beta"). The name
 * changes when the release's character changes, not on every bump.
 *
 *   0.4  Aurora  — liquid glass on the dashboard, folder-driven module library
 *   0.5  (next)  — the rescaled ladder: geometric thresholds, a clock in the
 *                  PDF reader, «сессия» as the plain timer's name
 *
 * Deliberately no build number: the commit hash already identifies an exact
 * build, and a fourth number nobody reads is one more thing to bump and forget.
 * ─────────────────────────────────────────────────────────────────────────
 */
export const RELEASE = {
  /** Short label shown in the ribbon. */
  channel: "closed beta test",

  /** The release's own name, shown beside the channel. */
  version: "Aurora 0.5",

  /** Greek letter used as the ribbon's mark. */
  greek: "β",
} as const;

/** The ribbon's full line: channel first, version in parentheses. */
export const RELEASE_LINE = `${RELEASE.channel} | (${RELEASE.version})`;
